// Optional browser regression suite. Run with Playwright and a local Chromium browser.
// No network calls, database writes or real accounts are required.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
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
async function check(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    reducedMotion: "no-preference",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e));
  const data = {
    "/api/auth/session": { user: { role: "member", displayName: "资料测试" } },
    "/api/resources": { items, completed: [], discovery },
    "/api/favorites": { ids: [] },
    "/api/assessments": {
      levels: {},
      dates: {},
      reviews: [],
      total: 0,
      next: null,
    },
  };
  await p.route("**/*", (r) => {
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
  await p.goto(root);
  await p.waitForSelector(".resource-title");
  const y = () => p.evaluate(() => scrollY);
  const top = () =>
    p.locator("#libraryGrid").evaluate((el) => el.getBoundingClientRect().top);
  const count = () => p.locator("#resultCount strong").textContent();
  const atRest = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  const role = async (id) =>
    width > 940
      ? p.click('[data-role="' + id + '"]')
      : p.selectOption("#roleSelect", id);
  const featured = p.locator("#featuredGrid .feature-card");
  assert.equal(await featured.count(), 4);
  assert(
    await p.evaluate(() => {
      const box = (sel) => document.querySelector(sel).getBoundingClientRect();
      return (
        box("#searchForm").bottom <= box("#featured").top &&
        box("#featured").bottom <= box("#library").top &&
        document.documentElement.scrollWidth <= innerWidth
      );
    }),
    "featured reading fits between search and filters",
  );
  const homeY = await y();
  await featured.first().click();
  await p.waitForSelector("#detailDialog[open]");
  await p.goBack();
  await p.waitForSelector("#detailDialog", { state: "hidden" });
  await atRest();
  assert.equal(await y(), homeY, "return to featured reading");
  assert(await featured.first().evaluate((el) => el === document.activeElement));
  await p.fill("#searchInput", "SPC");
  await p.waitForURL("**/#library?q=SPC");
  assert.equal(await y(), homeY, "typing in search");
  await p.press("#searchInput", "Enter");
  await atRest();
  assert((await top()) + 180 <= height, "search results in view");
  assert(Number(await count()) < items.length);
  await p.evaluate(() => window.scrollTo(0, 0));
  await atRest();
  await p.click('#featured a[href="#library"]');
  await atRest();
  assert.equal(Number(await count()), items.length);
  assert((await top()) + 180 <= height, "all resources in view");
  const start = await y(),
    gridTop = await top();
  for (const id of ["qc", "lead", "cqe", "pqe", "sqe", "system", "qc"]) {
    await role(id);
    await atRest();
    assert.equal(await y(), start, id);
    assert.equal(await top(), gridTop, id);
  }
  const rows = p.locator(".resource-title");
  const original = await rows.allTextContents();
  await p.click("#themeToggle");
  await p.click('[data-pick="ocean"]');
  await p.click('[data-mode-choice="auto"]');
  await p.emulateMedia({ colorScheme: "dark" });
  await p.waitForSelector('html[data-theme="dark"][data-palette="ocean"]');
  await p.click("#resetTheme");
  await p.keyboard.press("Escape");
  assert.equal(await y(), start, "theme menu");
  await p.click("#accountButton");
  await p.click("#myCenter");
  await p.waitForSelector(".rating-row");
  assert(await p.isDisabled("#saveReview"));
  for (const { id } of discovery.skills)
    await p.check(
      '#center input[name="' +
        id +
        '"][value="' +
        (id === "team" ? 1 : 3) +
        '"]',
    );
  assert.equal(await p.textContent("#masteryTotal"), "5");
  assert.equal(await p.locator(".growth-radar circle").count(), 6);
  assert.equal(
    await p.locator(".practice-grid article b").first().textContent(),
    "协同与管理",
  );
  assert(await p.isEnabled("#saveReview"));
  assert(
    await p
      .locator(".study-body")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await p.keyboard.press("Escape");
  await p.waitForSelector("#studyDialog", { state: "hidden" });
  await atRest();
  assert.equal(await y(), start, "growth center");
  await p.click("#gridView");
  await atRest();
  assert.equal(await y(), start, "switch to cards");
  assert.equal(await top(), gridTop);
  assert.deepEqual(await rows.allTextContents(), original);
  assert.equal(
    await p.locator("#libraryGrid .tool-figure").count(),
    original.length,
  );
  await role("sqe");
  await atRest();
  assert.equal(await y(), start, "filter cards");
  assert.equal(await top(), gridTop);
  const covers = await p
    .locator("#libraryGrid .resource-art")
    .evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundImage),
    );
  assert(new Set(covers).size > 1, "distinct covers");
  await role("qc");
  await p.click("#listView");
  await atRest();
  assert.equal(await y(), start, "switch to list");
  assert.deepEqual(await rows.allTextContents(), original);
  const total = Number(await count());
  assert(total > (await rows.count()));
  await p.click("#extraFilters summary");
  await p.selectOption("#toolSelect", "gauge");
  await p.click("#finishFilter");
  assert.equal(await count(), "1");
  assert.equal(await y(), start);
  await p.click("#resetFilters");
  await p.selectOption("#taskSelect", "complaint");
  assert.equal(
    await rows.first().getAttribute("href"),
    "#resource=template-8d",
  );
  await p.click("#resetFilters");
  await role("qc");
  await p.click(".matrix-link");
  await p.click('.matrix-tabs a[href*="analysis"]');
  await p.click("#growthLink");
  const nested = p.locator(".path-resources a").first();
  await nested.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const lessonY = () => p.locator(".study-body").evaluate((el) => el.scrollTop);
  const previous = await lessonY();
  await nested.click();
  await p.waitForSelector("#detailDialog[open]");
  await p.goBack();
  await p.waitForSelector("#detailDialog", { state: "hidden" });
  assert.equal(await lessonY(), previous);
  await p.keyboard.press("Escape");
  await p.waitForSelector("#studyDialog", { state: "hidden" });
  assert.equal(await y(), start);
  await p
    .locator("#loadMore")
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  const beforeMore = await y();
  await p.click("#loadMore");
  await atRest();
  assert.equal(await y(), beforeMore);
  assert.equal(await rows.count(), total);
  const row = rows.last();
  await row.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const before = await y(),
    url = p.url();
  for (const method of ["button", "back", "forward", "escape"]) {
    if (method === "forward") await p.goForward();
    else await row.click();
    await p.waitForSelector("#detailDialog[open]");
    if (method === "button") {
      await p.click("#detailDialog [data-save]");
      await p.waitForSelector('#detailDialog [data-save][aria-pressed="true"]');
      await p.click("#dialogClose");
    } else if (method === "escape") await p.keyboard.press("Escape");
    else await p.goBack();
    await p.waitForSelector("#detailDialog", { state: "hidden" });
    await atRest();
    assert.equal(await y(), before, method);
    assert.equal(p.url(), url);
    assert.equal(await rows.count(), total);
    assert(
      await row.evaluate((el) => el === document.activeElement),
      method + " focus",
    );
  }
  assert.deepEqual(errors, []);
  await p.close();
  console.log("Passed", width, height);
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const [w, h] of [
      [390, 844],
      [1440, 900],
      [320, 680],
      [768, 940],
    ])
      await check(browser, w, h);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
