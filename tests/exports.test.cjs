const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

function harness(cases) {
  const downloads = [];
  const controls = new Map();
  const context = vm.createContext({
    data: {
      cases,
      audits: [{ id: "A-1", title: "Assembly", date: "2026-12-23", v0: "fail", e0: "Original finding" }],
    },
    stages: { root: "Root cause", action: "Action", verify: "Verify", closed: "Closed" },
    verdicts: { pass: "Pass", fail: "Fail", na: "N/A" },
    document: {},
    $: (selector) => {
      if (!controls.has(selector)) controls.set(selector, { value: "" });
      return controls.get(selector);
    },
    download: (name, content) => downloads.push({ name, content }),
    today: () => "2026-12-23",
  });
  const read = (file) => fs.readFileSync(path.join(__dirname, "..", "public", file), "utf8");
  vm.runInContext(read("audits.js"), context);
  const app = read("app.js");
  const end = app.indexOf('document.addEventListener("click"');
  assert.ok(end > 0, "Expected application click-handler boundary");
  vm.runInContext(app.slice(0, end), context);
  return { context, controls, downloads };
}

const issue = (fields = {}) => ({
  id: "Q-1", title: "Inspection gap", source: "Audit", process: "Assembly", owner: "QA",
  risk: "\u4e2d", stage: "verify", due: "2027-01-15", auditId: "A-1", item: "0",
  containment: "Quarantine batch 88", cause: "Missing inspection instruction",
  action: "Update instruction", evidence: "Next three batches verified", updatedAt: "2026-12-23",
  ...fields,
});

test("audit report includes separate containment and root cause", () => {
  const { context, downloads } = harness([issue()]);
  vm.runInContext("report(0)", context);
  assert.equal(downloads.length, 1);
  assert.ok(downloads[0].name.endsWith(".txt"));
  assert.ok(downloads[0].content.includes("\u4e34\u65f6\u904f\u5236\uff1aQuarantine batch 88"));
  assert.ok(downloads[0].content.includes("Missing inspection instruction"));
  assert.ok(downloads[0].content.includes("Next three batches verified"));
});

test("audit report preserves legacy combined cause text", () => {
  const legacy = issue({ cause: "Legacy containment and root cause" });
  delete legacy.containment;
  const { context, downloads } = harness([legacy]);
  vm.runInContext("report(0)", context);
  assert.ok(downloads[0].content.includes(legacy.cause));
  assert.ok(!downloads[0].content.includes("undefined"));
});

test("CSV includes containment in the matching column", () => {
  const { context, downloads } = harness([issue()]);
  vm.runInContext("csv()", context);
  const [header, row] = downloads[0].content.slice(1).split("\r\n");
  assert.equal(header.split(",").length, 13);
  assert.equal(header.split(",")[8], "\u4e34\u65f6\u904f\u5236");
  assert.equal(row.split(",")[8], '"Quarantine batch 88"');
  assert.equal(row.split(",")[9], '"Missing inspection instruction"');
});

test("CSV respects the current stage and search filters", () => {
  const { context, controls, downloads } = harness([
    issue(), issue({ id: "Q-2", title: "Another issue" }), issue({ id: "Q-3", stage: "closed" }),
  ]);
  controls.get("#local")?.value;
  vm.runInContext('filter = "verify"; $("#local").value = "Inspection gap"; csv()', context);
  assert.ok(downloads[0].content.includes('"Q-1"'));
  assert.ok(!downloads[0].content.includes('"Q-2"'));
  assert.ok(!downloads[0].content.includes('"Q-3"'));
});

test("CSV escapes quoted multiline text and neutralizes formula input", () => {
  const { context, downloads } = harness([issue({
    containment: 'Hold "batch 88",\ncount all parts', cause: '=SUM(A1:A2)',
  })]);
  vm.runInContext("csv()", context);
  assert.ok(downloads[0].content.includes('"Hold ""batch 88"",\ncount all parts"'));
  assert.ok(downloads[0].content.includes('"\'=SUM(A1:A2)"'));
});
