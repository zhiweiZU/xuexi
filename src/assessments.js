import { skills } from "./discovery.js";

// Existing mastery marks remain authoritative for the exercise view. Only the
// distinctions that the original 2.5 table cannot express need extra rows.
export const assessmentSchema = [
  "CREATE TABLE IF NOT EXISTS skill_levels (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, skill_id TEXT NOT NULL, level INTEGER NOT NULL CHECK(level IN (1,2,4)), rated_at TEXT NOT NULL, PRIMARY KEY(user_id,skill_id))",
  "CREATE TABLE IF NOT EXISTS skill_reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, levels TEXT NOT NULL, created_at TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS reviews_by_user ON skill_reviews(user_id,id DESC)",
  "INSERT OR IGNORE INTO app_meta(key,value) VALUES('assessment_version','1')",
];
export function validLevels(levels) {
  return (
    levels &&
    typeof levels === "object" &&
    !Array.isArray(levels) &&
    Object.keys(levels).length === skills.length &&
    skills.every(({ id }) => [1, 2, 3, 4].includes(levels[id]))
  );
}
const current =
  "SELECT skill_id,3 AS level,completed_at AS rated_at FROM skill_progress WHERE user_id=? AND NOT EXISTS(SELECT 1 FROM skill_levels l WHERE l.user_id=skill_progress.user_id AND l.skill_id=skill_progress.skill_id) UNION ALL SELECT skill_id,level,rated_at FROM skill_levels WHERE user_id=?";
export async function readAssessments(db, userId, before = 0) {
  const [marks, count, rows] = await db.batch([
    db.prepare(current).bind(userId, userId),
    db
      .prepare("SELECT COUNT(*) AS n FROM skill_reviews WHERE user_id=?")
      .bind(userId),
    db
      .prepare(
        "SELECT id,levels,created_at AS date FROM skill_reviews WHERE user_id=? AND (?=0 OR id<?) ORDER BY id DESC LIMIT 21",
      )
      .bind(userId, before, before),
  ]);
  const take = rows.results.slice(0, 20);
  return {
    levels: Object.fromEntries(marks.results.map((x) => [x.skill_id, x.level])),
    dates: Object.fromEntries(
      marks.results.map((x) => [x.skill_id, x.rated_at]),
    ),
    total: count.results[0].n,
    reviews: take.map((x) => ({ ...x, levels: JSON.parse(x.levels) })),
    next: rows.results.length > 20 ? take.at(-1).id : null,
  };
}
function clearCurrent(db, userId) {
  return [
    db.prepare("DELETE FROM skill_levels WHERE user_id=?").bind(userId),
    db.prepare("DELETE FROM skill_progress WHERE user_id=?").bind(userId),
  ];
}
export function saveAssessment(db, userId, levels, date) {
  const writes = clearCurrent(db, userId);
  for (const { id } of skills) {
    if (levels[id] >= 3)
      writes.push(
        db
          .prepare(
            "INSERT INTO skill_progress(user_id,skill_id,completed_at) VALUES(?,?,?)",
          )
          .bind(userId, id, date),
      );
    if (levels[id] !== 3)
      writes.push(
        db
          .prepare(
            "INSERT INTO skill_levels(user_id,skill_id,level,rated_at) VALUES(?,?,?,?)",
          )
          .bind(userId, id, levels[id], date),
      );
  }
  writes.push(
    db
      .prepare(
        "INSERT INTO skill_reviews(user_id,levels,created_at) VALUES(?,?,?)",
      )
      .bind(userId, JSON.stringify(levels), date),
  );
  return db.batch(writes);
}
export function setMastery(db, userId, skill, on, date) {
  return db.batch([
    on
      ? db
          .prepare(
            "INSERT OR IGNORE INTO skill_progress(user_id,skill_id,completed_at) VALUES(?,?,?)",
          )
          .bind(userId, skill, date)
      : db
          .prepare("DELETE FROM skill_progress WHERE user_id=? AND skill_id=?")
          .bind(userId, skill),
    db
      .prepare(
        "DELETE FROM skill_levels WHERE user_id=? AND skill_id=? AND (level<4 OR ?=0)",
      )
      .bind(userId, skill, on ? 1 : 0),
  ]);
}
export function deleteAssessments(db, userId, reviewId) {
  if (reviewId)
    return db
      .prepare("DELETE FROM skill_reviews WHERE user_id=? AND id=?")
      .bind(userId, reviewId)
      .run();
  return db.batch([
    ...clearCurrent(db, userId),
    db.prepare("DELETE FROM skill_reviews WHERE user_id=?").bind(userId),
  ]);
}
