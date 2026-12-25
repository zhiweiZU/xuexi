const test = require("node:test");
const assert = require("node:assert/strict");
const {
  discovery,
  profileFor,
  sanitizeProfile,
} = require("../src/discovery.js");
const { seeds } = require("../src/seed.js");

test("every tool has a purpose, one skill and an explicit level for each role", () => {
  const { roles, skills, tools, tasks } = discovery;
  for (const group of Object.values(discovery))
    assert.equal(new Set(group.map((x) => x.id)).size, group.length);
  assert.deepEqual(
    skills.map((x) => x.id),
    ["inspection", "analysis", "control", "solving", "system", "team"],
  );
  assert.deepEqual(
    roles.map((x) => x.id),
    ["qc", "pqe", "sqe", "cqe", "system", "lead"],
  );
  for (const tool of tools) {
    assert.ok(skills.some((s) => s.id === tool.skill));
    assert.ok(tool.use);
    for (const r of roles)
      assert.ok([1, 2, 3].includes(tool.levels[r.id]), tool.id);
  }
  for (const r of roles) {
    assert.ok(r.focus && r.abilities && r.priority.length);
    assert.equal(new Set(r.priority).size, r.priority.length);
    for (const id of r.priority)
      assert.ok(
        tools.find((t) => t.id === id)?.levels[r.id] >= 2,
        r.id + " " + id,
      );
  }
  for (const skill of skills)
    assert.ok(tools.some((t) => t.skill === skill.id));
  for (const task of tasks)
    assert.ok(profileFor(task.primary).tasks.includes(task.id));
});

test("14 original resources have direct role, task, skill and tool associations", () => {
  const expected = {
    "8d": ["cqe pqe sqe", "complaint", "solving", "8d"],
    "5why": ["pqe sqe cqe", "cause", "solving", "5why"],
    audit: ["system sqe pqe", "audit", "system", "audit"],
    pfmea: ["pqe sqe", "control", "control", "pfmea"],
    msa: ["pqe sqe qc", "", "inspection", "msa"],
    spc: ["pqe sqe", "", "control", "spc"],
    process: ["system lead", "", "system", "process"],
    iso: ["system lead", "", "system", "standards"],
    iatf: ["system sqe", "", "system", "standards"],
    csr: ["cqe system", "", "system", "csr"],
  };
  for (const id of ["8d", "5why", "audit", "pfmea"])
    expected["template-" + id] = [...expected[id]];
  expected["template-pfmea"][3] = "pfmea plan";
  assert.deepEqual(Object.keys(expected).sort(), seeds.map((x) => x.id).sort());
  for (const { id } of seeds) {
    const p = profileFor(id);
    assert.deepEqual(
      [
        p.roles.join(" "),
        p.tasks.join(" "),
        p.skills.join(" "),
        p.tools.join(" "),
      ],
      expected[id],
      id,
    );
    assert.equal(p.primarySkill, p.skills[0]);
    assert.deepEqual(sanitizeProfile(p), p);
    assert.ok(
      p.tools.every(
        (tool) =>
          discovery.tools.find((t) => t.id === tool).skill === p.primarySkill,
      ),
    );
  }
});

test("2.3 profiles adopt only unchanged defaults, without overwriting editorial decisions", () => {
  const old = {
    roles: ["qc", "pqe", "system", "sqe"],
    skills: ["system"],
    tasks: [],
    aliases: ["我的审核表"],
  };
  const copy = structuredClone(old);
  const next = profileFor("template-audit", old);
  assert.deepEqual(old, copy);
  assert.deepEqual(next.roles, ["system", "sqe", "pqe"]);
  assert.deepEqual(next.tasks, []);
  assert.deepEqual(next.aliases, old.aliases);
  assert.deepEqual(next.tools, ["audit"]);
  const why = profileFor("template-5why", {
    roles: ["sqe"],
    tasks: ["complaint", "cause"],
    skills: ["solving", "analysis"],
  });
  assert.deepEqual(why.skills, ["solving"]);
  assert.deepEqual(why.roles, ["sqe"]);
  assert.deepEqual(why.tasks, ["cause"]);
  assert.deepEqual(
    profileFor("csr", { tasks: ["complaint"], skills: ["team", "system"] })
      .tasks,
    [],
  );
  const manual = { ...next, roles: old.roles, tools: [] };
  assert.deepEqual(profileFor("template-audit", manual), manual);
  const upload = profileFor("custom", {
    roles: ["qc"],
    skills: ["team", "analysis"],
  });
  assert.equal(upload.primarySkill, "team");
  assert.deepEqual(upload.skills, ["team", "analysis"]);
  assert.deepEqual(profileFor("custom").tools, []);
});

test("editor keeps a single primary skill, preserves extra skills, and discards unknown or duplicate assignments", () => {
  const result = sanitizeProfile({
    roles: ["qc", "qc", "bad"],
    tasks: ["cause", "bad"],
    primarySkill: "solving",
    skills: ["analysis", "bad", "solving", "analysis"],
    tools: ["5why", "5why", "invalid"],
    aliases: " 漏检、漏检，发生原因",
  });
  assert.deepEqual(result, {
    roles: ["qc"],
    tasks: ["cause"],
    primarySkill: "solving",
    skills: ["solving", "analysis"],
    tools: ["5why"],
    aliases: ["漏检", "发生原因"],
  });
  assert.deepEqual(profileFor("custom", result), result);
});
