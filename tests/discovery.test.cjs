const test = require("node:test");
const assert = require("node:assert/strict");

test("an existing library upgrades without reimporting removed resources or changing published data", async () => {
  const { DatabaseSync } = require("node:sqlite");
  const { schema, discoverySchema } = await import("../src/schema.js");
  const { initialize } = await import("../src/api.js");
  const db = new DatabaseSync(":memory:");
  try {
    for (const s of schema) db.exec(s);
    db.exec(
      "INSERT INTO app_meta VALUES('schema_version','1'); INSERT INTO resources (id,title,kind,downloads,created_at,updated_at,status) VALUES('8d','自定义标题','方法卡',17,'t','u','archived');",
    );
    const before = db.prepare("SELECT * FROM resources").all();
    await initialize({
      prepare: (sql) => ({ first: () => db.prepare(sql).get(), sql }),
      batch: (stmts) => stmts.map((s) => db.exec(s.sql)),
    });
    db.exec("INSERT INTO resource_discovery VALUES('8d','{}')");
    for (const s of discoverySchema) db.exec(s);
    assert.deepEqual(db.prepare("SELECT * FROM resources").all(), before);
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM resource_discovery").get().n,
      1,
    );
    db.exec("DELETE FROM resources WHERE id='8d'");
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM resource_discovery").get().n,
      0,
    );
  } finally {
    db.close();
  }
});
