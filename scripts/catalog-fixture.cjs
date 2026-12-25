// Shared, offline Playwright catalog. Give each page its own sample resources.
const path = require("node:path");
const { seeds } = require("../src/seed.js");
const { toolPack } = require("../src/tool-pack.js");
const {
  discovery,
  profileFor,
  sanitizeProfile,
} = require("../src/discovery.js");
const items = [
  ...seeds.map((x) => ({
    ...x,
    profile: profileFor(x.id),
    featured: ["spc", "8d", "iatf", "pfmea"].includes(x.id),
  })),
  ...toolPack.map(({ key, roles, skill, tasks, title, code, text, tags }) => ({
    id: "tool-" + key,
    title,
    code,
    text,
    tags,
    kind: "模板",
    steps: [],
    profile: sanitizeProfile({
      roles,
      primarySkill: skill,
      tasks,
      tools: [key],
    }),
  })),
];
const root = "http://catalog.test/";
async function fixture(browser, width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "no-preference",
  });
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e));
  const data = {
    "/api/auth/session": {
      user: { id: "member-a", role: "member", displayName: "资料测试" },
    },
    "/api/resources": {
      items: structuredClone(items),
      completed: [],
      discovery,
    },
    "/api/favorites": { ids: [] },
    "/api/assessments": {
      levels: {},
      dates: {},
      reviews: [],
      total: 0,
      next: null,
    },
  };
  await p.context().route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.origin + "/" !== root) return r.abort();
    const f = u.pathname;
    if (data[f]) return r.fulfill({ json: data[f] });
    if (f.startsWith("/api/favorites/"))
      return r.fulfill({ json: { ok: true } });
    return r.fulfill({
      path: path.join(__dirname, "..", "public", f === "/" ? "index.html" : f),
    });
  });
  return { p, root, data, errors };
}
module.exports = fixture;
