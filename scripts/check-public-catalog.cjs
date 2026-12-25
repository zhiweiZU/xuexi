// Browser check against a running instance with the standard sample resources.
// Uses a fresh visitor context, with no account creation or updates.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const root = process.env.CATALOG_URL || "http://127.0.0.1:4174";
const queries = new Map([
  ["客户投诉怎么回复", ["template-8d", "tool-5w2h"]],
  ["来料不合格", ["tool-aql", "tool-scar"]],
  ["来料抽检", ["tool-aql"]],
  ["PPAP清单", ["tool-ppap"]],
  ["ＰＰＡＰ 清单", ["tool-ppap"]],
  ["要给客户回8D", ["template-8d", "8d"]],
  ["8D模板", ["template-8d"]],
  ["现场审核", ["template-audit", "audit"]],
  ["量具不准", ["msa"]],
]);
async function check(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    colorScheme: width === 320 ? "dark" : "light",
  });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (request) => {
    if (
      new URL(request.url()).pathname.startsWith("/api/") &&
      request.method() !== "GET"
    )
      errors.push(request.method());
  });
  await p.goto(root);
  if (width === 320) {
    await p.click("#themeToggle");
    await p.click("[data-mode-choice=dark]");
    await p.keyboard.press("Escape");
    assert.equal(await p.getAttribute("html", "data-theme"), "dark");
  }
  await p.waitForSelector("#libraryGrid .resource-title");
  const y = () => p.evaluate(() => scrollY);
  const idList = (sel) =>
    p
      .locator(sel)
      .evaluateAll((links) => links.map((link) => link.hash.slice(10)));
  const noOverflow = async () =>
    assert(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open]"),
        ].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
    );
  const close = async () => {
    await p.click("#dialogClose");
    await p.waitForSelector("#detailDialog", { state: "hidden" });
  };
  assert.equal(await p.locator(".desktop-nav a").count(), 4);
  assert(await p.locator("#libraryGate").isHidden());
  await noOverflow();
  const featured = p.locator('#featuredGrid a[href="#resource=8d"]');
  await featured.click();
  assert.equal(await p.innerText("#readerLabel"), "资料摘要");
  assert.equal(
    await p
      .locator(
        "#detailDialog :is(a[download],iframe,.detail-steps,.resource-content,[data-save])",
      )
      .count(),
    0,
  );
  assert.deepEqual(await idList(".companions a"), [
    "template-8d",
    "5why",
    "tool-fishbone",
    "tool-contain",
    "tool-follow",
  ]);
  await noOverflow();
  assert(
    await p.locator("#detailDialog").evaluate((el) => {
      const box = el.getBoundingClientRect(),
        bar = el.querySelector(".detail-actions").getBoundingClientRect();
      return (
        (innerWidth <= 740 ? box.left === 0 : box.left > 0) &&
        bar.bottom <= innerHeight + 1 &&
        bar.top >= 0
      );
    }),
  );
  await p.click('.companions a[href="#resource=template-8d"]');
  await p.click("#readerBack");
  await p.waitForSelector('#detailTitle:text-is("8D 问题解决")');
  await p.click('.companions a[href="#resource=tool-fishbone"]');
  await p.click("#detailDialog [data-account]");
  await p.waitForSelector("#accountDialog[open]");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#accountDialog", { state: "hidden" });
  assert(p.url().endsWith("#resource=tool-fishbone"));
  await close();
  assert.equal(await y(), 0);
  assert(await featured.evaluate((el) => el === document.activeElement));
  for (const [query, expected] of queries) {
    await p.fill("#searchInput", query);
    await p.press("#searchInput", "Enter");
    const hits = await idList("#libraryGrid .resource-title");
    assert.equal(hits[0], expected[0], query);
    for (const id of expected) assert(hits.includes(id), query + " " + id);
    if (width === 1440) console.log(query, hits.length, hits.join(", "));
  }
  await p.click('[data-clear="q"]');
  assert.equal(await p.inputValue("#searchInput"), "");
  await p.selectOption("#taskSelect", "complaint");
  await p.selectOption("#kindSelect", "模板");
  const start = await y();
  await noOverflow();
  if (width <= 740) {
    await p.click("#conditionToggle");
    assert.equal(await p.locator("#activeFilters button:visible").count(), 2);
  }
  await p.click('[data-clear="task"]');
  assert.equal(await p.inputValue("#kindSelect"), "模板");
  assert.equal(await p.inputValue("#taskSelect"), "");
  assert.equal(await y(), start);
  await p.click("#savedFilter");
  await p.waitForSelector("#accountDialog[open]");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#accountDialog", { state: "hidden" });
  await p.waitForFunction(() => !location.hash.includes("saved=1"));
  assert.equal(await y(), start);
  await p.click("#gridView");
  await noOverflow();
  await p.locator(".resource-title").first().click();
  await p.waitForSelector("#detailDialog[open]");
  await p.goBack();
  await p.waitForSelector("#detailDialog", { state: "hidden" });
  assert.equal(await y(), start);
  assert.equal(await p.inputValue("#kindSelect"), "模板");
  assert.deepEqual(errors, []);
  await p.close();
  console.log("Visitor checks passed", width, height);
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
      [320, 680],
      [768, 940],
    ])
      await check(browser, width, height);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
