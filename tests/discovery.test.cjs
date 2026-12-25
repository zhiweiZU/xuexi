const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { schema, discoverySchema } = require("../src/schema.js");
const { initialize } = require("../src/api.js");
const { installWorkbooks } = require("../src/install-workbooks.js");
const { toolPack } = require("../src/tool-pack.js");
const { tools, profileFor } = require("../src/discovery.js");
const { seeds } = require("../src/seed.js");

function localBinding(db) {
  return {
    prepare(sql) {
      return {
        sql,
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
        first() {
          return db.prepare(sql).get(...this.values);
        },
        run() {
          return db.prepare(sql).run(...this.values);
        },
      };
    },
    batch(stmts) {
      db.exec("BEGIN");
      try {
        for (const s of stmts) s.run();
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
  };
}

function previousLibrary() {
  const db = new DatabaseSync(":memory:");
  for (const sql of schema) db.exec(sql);
  db.exec(
    "INSERT INTO app_meta VALUES('schema_version','1'); INSERT INTO resources (id,title,kind,downloads,created_at,updated_at,status) VALUES('8d','自定义标题','方法卡',17,'t','u','archived');",
  );
  return db;
}

test("upgrade preserves existing records, old deletions, assignments and progress and adds one workbook per missing tool", async () => {
  const db = previousLibrary();
  try {
    const previous = db.prepare("SELECT * FROM resources").all();
    const binding = localBinding(db);
    await initialize(binding);
    assert.deepEqual(
      db.prepare("SELECT * FROM resources WHERE id NOT LIKE 'tool-%'").all(),
      previous,
    );
    db.exec(
      "INSERT INTO resource_discovery VALUES('8d','{}'); INSERT INTO users(id,username,display_name,password_hash,created_at) VALUES('1','demo','测试','unused','t'); INSERT INTO skill_progress VALUES('1','analysis','t'); INSERT INTO favorites VALUES('1','8d','t');",
    );
    for (const s of discoverySchema) db.exec(s);
    const rows = db
      .prepare(
        "SELECT r.*,d.profile,f.size,f.name,f.mime,c.data FROM resources r JOIN resource_discovery d ON d.resource_id=r.id JOIN files f ON f.id=r.file_id JOIN file_chunks c ON c.file_id=f.id",
      )
      .all();
    const assigned = new Set(seeds.flatMap((x) => profileFor(x.id).tools));
    assert.equal(rows.length, 22);
    for (const row of rows) {
      const p = JSON.parse(row.profile);
      assert.equal(p.tools.length, 1);
      assert.ok(!assigned.has(p.tools[0]));
      assigned.add(p.tools[0]);
      assert.equal(
        p.primarySkill,
        tools.find((t) => t.id === p.tools[0]).skill,
      );
      assert.ok(p.roles.length);
      assert.equal(row.status, "published");
      assert.equal(row.kind, "模板");
      assert.deepEqual(p, profileFor(row.id, p));
      assert.match(row.content, /复核要点/);
      assert.equal(row.size, row.data.length);
      assert.ok(row.size < 256 * 1024);
      assert.equal(row.name, row.title + ".xlsx");
      assert.match(row.mime, /spreadsheetml/);
      assert.equal(
        Buffer.from(row.data).toString("base64"),
        toolPack.find((f) => f.key === p.tools[0]).xlsx,
      );
    }
    assert.equal(assigned.size, tools.length);
    db.exec(
      "DELETE FROM resources WHERE id='tool-kpi'; UPDATE resources SET title='保留修改',status='archived' WHERE id='tool-team';",
    );
    await installWorkbooks(binding);
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM resources WHERE id='tool-kpi'").get()
        .n,
      0,
    );
    assert.equal(
      db
        .prepare(
          "SELECT title FROM resources WHERE status='archived' AND id='tool-team'",
        )
        .get().title,
      "保留修改",
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) n FROM skill_progress").get().n,
      1,
    );
    assert.equal(db.prepare("SELECT COUNT(*) n FROM favorites").get().n, 1);
    db.exec("DELETE FROM resources WHERE id='8d'");
    assert.equal(
      db
        .prepare(
          "SELECT COUNT(*) n FROM resource_discovery WHERE resource_id='8d'",
        )
        .get().n,
      0,
    );
  } finally {
    db.close();
  }
});

test("2.4 database skips an existing title, handles a failed batch and concurrent first requests", async () => {
  const db = previousLibrary();
  try {
    for (const sql of discoverySchema) db.exec(sql);
    db.prepare("UPDATE resources SET title=? WHERE id='8d'").run(
      toolPack[1].title,
    );
    db.exec(
      "INSERT INTO resource_discovery VALUES('8d','{}'); INSERT INTO users(id,username,display_name,password_hash,created_at) VALUES('1','demo','测试','unused','t'); INSERT INTO skill_progress VALUES('1','control','t'); INSERT INTO favorites VALUES('1','8d','t'); CREATE TRIGGER simulate BEFORE INSERT ON resources WHEN NEW.id='tool-team' BEGIN SELECT RAISE(ABORT,'simulate'); END;",
    );
    const binding = localBinding(db);
    await assert.rejects(installWorkbooks(binding), /simulate/);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM files").get().n, 0);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM resources").get().n, 1);
    db.exec("DROP TRIGGER simulate");
    await Promise.all([installWorkbooks(binding), installWorkbooks(binding)]);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM resources").get().n, 22);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM files").get().n, 21);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM file_chunks").get().n, 21);
    assert.equal(
      db
        .prepare(
          "SELECT profile FROM resource_discovery WHERE resource_id='8d'",
        )
        .get().profile,
      "{}",
    );
    assert.equal(
      db.prepare("SELECT downloads FROM resources WHERE id='8d'").get()
        .downloads,
      17,
    );
    assert.equal(
      db.prepare("SELECT resource_id FROM favorites").get().resource_id,
      "8d",
    );
    assert.equal(
      db.prepare("SELECT skill_id FROM skill_progress").get().skill_id,
      "control",
    );
  } finally {
    db.close();
  }
});
