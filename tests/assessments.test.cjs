const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { schema, discoverySchema } = require("../src/schema.js");
const {
  assessmentSchema,
  validLevels,
  readAssessments,
  saveAssessment,
  setMastery,
  deleteAssessments,
} = require("../src/assessments.js");
const levels = {
  inspection: 4,
  analysis: 3,
  system: 1,
  team: 2,
  control: 3,
  solving: 4,
};
function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const sql of [...schema, ...discoverySchema]) db.exec(sql);
  db.exec(
    "INSERT INTO users(id,username,display_name,password_hash,created_at) VALUES('a','first','一','unused','t'),('b','second','二','unused','t');INSERT INTO skill_progress VALUES('a','team','old')",
  );
  for (const sql of [...assessmentSchema, ...assessmentSchema]) db.exec(sql);
  return {
    db,
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            run: () =>
              stmt.columns().length
                ? { results: stmt.all(...args) }
                : { meta: stmt.run(...args) },
          };
        },
      };
    },
    batch(stmts) {
      db.exec("BEGIN");
      try {
        const r = stmts.map((s) => s.run());
        db.exec("COMMIT");
        return r;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
test("only complete assessments with six known skills and integer levels 1–4 can be saved", () => {
  assert(validLevels(levels));
  for (const input of [
    null,
    [],
    {},
    { ...levels, extra: 1 },
    ...[0, 5, null, 1.5, "2", true].map((team) => ({ ...levels, team })),
  ])
    assert(!validLevels(input));
});
test("upgrade preserves marks without inventing scores, history is independent of exercises", async (t) => {
  const db = setup(t);
  const legacy = await readAssessments(db, "a");
  assert.deepEqual(legacy.levels, { team: 3 });
  assert.deepEqual(legacy.dates, { team: "old" });
  assert.equal(legacy.total, 0);
  await saveAssessment(db, "a", levels, "today");
  assert.deepEqual((await readAssessments(db, "a")).levels, levels);
  const mastered = () =>
    db.db
      .prepare(
        "SELECT skill_id FROM skill_progress WHERE user_id='a' ORDER BY skill_id",
      )
      .all()
      .map((r) => r.skill_id);
  assert.deepEqual(mastered(), [
    "analysis",
    "control",
    "inspection",
    "solving",
  ]);
  await setMastery(db, "a", "inspection", true, "later");
  await setMastery(db, "a", "team", true, "later");
  await setMastery(db, "a", "solving", false, "later");
  const a = await readAssessments(db, "a");
  assert.deepEqual(a.reviews[0].levels, levels);
  assert.equal(a.levels.inspection, 4);
  assert.equal(a.levels.team, 3);
  assert.equal(a.levels.solving, undefined);
  assert.equal(a.dates.team, "later");
  await deleteAssessments(db, "a", a.reviews[0].id);
  assert.deepEqual((await readAssessments(db, "a")).levels, a.levels);
});
test("history pages, data removal and account cascade remain scoped to the owner", async (t) => {
  const db = setup(t);
  for (let i = 0; i < 23; i++) await saveAssessment(db, "a", levels, String(i));
  await saveAssessment(db, "b", levels, "other");
  const b = await readAssessments(db, "b");
  const page = await readAssessments(db, "a");
  const last = await readAssessments(db, "a", page.next);
  assert.equal(page.total, 23);
  assert.equal(page.reviews.length, 20);
  assert.deepEqual(
    last.reviews.map((x) => x.date),
    ["2", "1", "0"],
  );
  assert.equal(last.next, null);
  await deleteAssessments(db, "a", b.reviews[0].id);
  await deleteAssessments(db, "a");
  assert.deepEqual(await readAssessments(db, "b"), b);
  assert.deepEqual(await readAssessments(db, "a"), {
    levels: {},
    dates: {},
    total: 0,
    reviews: [],
    next: null,
  });
  db.db.exec("DELETE FROM users WHERE id='b'");
  assert.deepEqual(
    await readAssessments(db, "b"),
    await readAssessments(db, "a"),
  );
});
test("failed save rolls back marks and ratings together", async (t) => {
  const db = setup(t);
  const old = await readAssessments(db, "a");
  db.db.exec(
    "CREATE TRIGGER stop BEFORE INSERT ON skill_reviews BEGIN SELECT RAISE(ABORT,'test failure');END",
  );
  assert.throws(() => saveAssessment(db, "a", levels, "today"), /test failure/);
  assert.deepEqual(await readAssessments(db, "a"), old);
});
