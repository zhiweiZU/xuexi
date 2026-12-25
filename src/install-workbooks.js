import { toolPack } from "./tool-pack.js";
import { sanitizeProfile } from "./discovery.js";

const marker = "workbook_pack_25";
const mime =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const themes = {
  inspection: ["ruler", "green"],
  analysis: ["chart", "blue"],
  solving: ["layers", "green"],
  control: ["shield", "violet"],
  team: ["network", "orange"],
};

// D1 executes a batch in a single transaction. Guard each write as well as the
// initial read because two Worker instances may see the previous version.
export async function installWorkbooks(db) {
  const installed = "SELECT value FROM app_meta WHERE key='" + marker + "'";
  if (await db.prepare(installed).first()) return;
  const time = new Date().toISOString();
  const statements = [];
  const pending = "NOT EXISTS(" + installed + ")";
  for (const f of toolPack) {
    const resourceId = "tool-" + f.key,
      fileId = "xlsx-25-" + f.key;
    const [icon, tone] = themes[f.skill];
    const bytes =
      typeof Uint8Array.fromBase64 === "function"
        ? Uint8Array.fromBase64(f.xlsx)
        : Uint8Array.from(atob(f.xlsx), (c) => c.charCodeAt(0));
    const profile = sanitizeProfile({
      roles: f.roles,
      primarySkill: f.skill,
      tasks: f.tasks,
      tools: [f.key],
    });
    const content = [
      "填写方法",
      f.how,
      "",
      "复核要点",
      f.tip,
      "",
      "工作簿包含填写示例、空白表单和使用说明。示例均为虚构，实际执行请按适用的受控文件。在线预览显示文字和示例值，下载后可使用完整格式、公式或图表。",
    ].join("\n");
    const absent =
      pending +
      " AND NOT EXISTS(SELECT 1 FROM resources WHERE id=? OR title=?)";
    statements.push(
      db
        .prepare(
          "INSERT INTO files(id,name,mime,size,created_at) SELECT ?,?,?,?,? WHERE " +
            absent,
        )
        .bind(
          fileId,
          f.title + ".xlsx",
          mime,
          bytes.length,
          time,
          resourceId,
          f.title,
        ),
      db
        .prepare(
          "INSERT INTO file_chunks(file_id,chunk_no,data) SELECT ?,0,? WHERE " +
            absent,
        )
        .bind(fileId, bytes.buffer, resourceId, f.title),
      db
        .prepare(
          "INSERT INTO resources(id,title,kind,summary,content,tags,code,english,tone,icon,status,file_id,version,created_at,updated_at) SELECT ?,?,'模板',?,?,?,?,'EXCEL TEMPLATE',?,?,'published',?,'1.0',?,? WHERE " +
            absent,
        )
        .bind(
          resourceId,
          f.title,
          f.text,
          content,
          JSON.stringify(f.tags),
          f.code,
          tone,
          icon,
          fileId,
          time,
          time,
          resourceId,
          f.title,
        ),
      db
        .prepare(
          "INSERT INTO resource_discovery(resource_id,profile) SELECT id,? FROM resources WHERE id=? AND file_id=? AND created_at=? AND " +
            pending,
        )
        .bind(JSON.stringify(profile), resourceId, fileId, time),
    );
  }
  statements.push(
    db
      .prepare("INSERT OR IGNORE INTO app_meta(key,value) VALUES(?,?)")
      .bind(marker, time),
  );
  await db.batch(statements);
}
