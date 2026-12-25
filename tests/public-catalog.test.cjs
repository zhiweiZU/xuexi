const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { schema, discoverySchema } = require("../src/schema.js");
const { publicCatalog } = require("../src/api.js");

test("public catalog contains only published summaries and safe discovery data", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const sql of [...schema, ...discoverySchema]) db.exec(sql);
  db.exec(
    "INSERT INTO files VALUES ('att','private-filename.xlsx','sheet',255,'t');" +
      "INSERT INTO resources (id,title,kind,summary,content,tip,steps,status,file_id,created_at,updated_at) VALUES " +
      "('a','清单','模板','公开简介','private-text','private-tip','[[1,2]]','published','att','t','t')," +
      "('b','private-draft','模板','','','','[]','draft',null,'t','t')," +
      "('c','private-archived','模板','','','','[]','archived',null,'t','t')",
  );
  db.prepare("INSERT INTO resource_discovery VALUES (?,?)").run(
    "a",
    JSON.stringify({
      primarySkill: "control",
      roles: ["sqe"],
      tools: ["ppap"],
      aliases: ["private-alias"],
    }),
  );
  const source = {
    prepare: (sql) => ({ all: () => ({ results: db.prepare(sql).all() }) }),
  };
  const result = await publicCatalog(source);
  assert.equal(result.items.length, 1);
  const [row] = result.items;
  assert.equal(row.text, "公开简介");
  assert.equal(row.format, "XLSX");
  assert.deepEqual(row.profile.tools, ["ppap"]);
  assert.deepEqual(Object.keys(result).sort(), ["discovery", "items"]);
  assert.deepEqual(
    Object.keys(row).sort(),
    [
      "id",
      "title",
      "kind",
      "text",
      "tags",
      "featured",
      "icon",
      "code",
      "english",
      "version",
      "updatedAt",
      "format",
      "profile",
    ].sort(),
  );
  assert(!JSON.stringify(result).includes("private-"));
  assert(
    result.discovery.skills.every(
      (s) => !("practice" in s) && !("outcome" in s),
    ),
  );
  db.exec("UPDATE resources SET status='archived' WHERE id='a'");
  assert.deepEqual((await publicCatalog(source)).items, []);
});
