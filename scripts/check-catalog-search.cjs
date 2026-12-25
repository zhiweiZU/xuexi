// Run against a seeded catalog. Only public reads are sent to the site.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fixture = require("./catalog-fixture.cjs");
const root = process.env.CATALOG_URL || "http://127.0.0.1:4174";

async function check(browser, width, height) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const y = () => p.evaluate(() => scrollY);
  const params = () =>
    p.evaluate(() =>
      Object.fromEntries(new URLSearchParams(location.hash.split("?")[1])),
    );
  const count = async () => Number(await p.innerText("#resultCount strong"));
  const noOverflow = async () =>
    assert(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            "#searchPreview:not([hidden]), #librarySearch",
          ),
        ].every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
    );
  const options = p.locator("#searchOptions [role=option]");
  const rows = p.locator("#libraryGrid .resource-title");
  const home = p.locator("#searchInput"),
    inline = p.locator("#libraryQuery");
  // Hold the directory response until the user starts typing.
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await p.route("**/api/catalog", async (route) => {
    await gate;
    await route.continue();
  });
  await p.goto(root);
  await home.fill("模板");
  release();
  await options.first().waitFor();
  assert.equal(await inline.inputValue(), "模板");
  assert.equal(await options.count(), 4);
  assert((await count()) > 4);
  assert.deepEqual(
    await options.evaluateAll((els) => els.map((el) => el.dataset.result)),
    await rows.evaluateAll((els) =>
      els.slice(0, 4).map((el) => el.hash.slice(10)),
    ),
  );
  await noOverflow();
  await home.press("ArrowUp");
  assert.equal(
    await home.getAttribute("aria-activedescendant"),
    "searchOption3",
  );
  await home.press("Escape");
  assert.equal(await home.inputValue(), "模板");
  assert.equal(await home.getAttribute("aria-expanded"), "false");
  await home.press("ArrowDown");
  const id = await options.first().getAttribute("data-result");
  await home.press("Enter");
  await p.waitForSelector("#detailDialog[open]");
  assert.equal(new URL(p.url()).hash, "#resource=" + id);
  assert.equal(await p.innerText("#readerLabel"), "资料摘要");
  await p.goBack();
  await p.waitForSelector("#detailDialog", { state: "hidden" });
  assert.equal(await y(), 0);
  assert.equal(
    await home.evaluate((el) => el === document.activeElement),
    true,
  );
  await home.click();
  await p.click("#previewAll");
  const start = await y();
  assert(start > 0);
  await p.keyboard.press("/");
  assert(await inline.evaluate((el) => el === document.activeElement));
  await p.click('#librarySearch [data-clear="q"]');
  if (width > 940) await p.click('[data-role="qc"]');
  else await p.selectOption("#roleSelect", "qc");
  await p.selectOption("#kindSelect", "模板");
  await p.selectOption("#sortSelect", "name");
  const filters = { kind: "模板", role: "qc", sort: "name" };
  await inline.fill("PPAP");
  await inline.press("Enter");
  assert.equal(await y(), start);
  assert.equal(await count(), 0);
  assert.deepEqual(await params(), { ...filters, q: "PPAP" });
  assert(await p.isVisible("#emptyExpand"));
  await noOverflow();
  await p.click("#emptyExpand");
  assert.deepEqual(await params(), { q: "PPAP", sort: "name" });
  assert.equal(await rows.first().getAttribute("href"), "#resource=tool-ppap");
  assert.equal(await home.inputValue(), "PPAP");
  await inline.fill("未收录的检索词");
  assert(await p.isHidden("#emptyExpand"));
  assert(await p.isVisible("#emptyReset"));
  await p.click("#emptyReset");
  assert.equal(await inline.inputValue(), "");
  await p.goto(root + "/#library?" + new URLSearchParams(filters));
  await p.waitForFunction(
    () => document.querySelector("#roleSelect").value === "qc",
  );
  await p.evaluate(() => window.scrollTo(0, 0));
  if (await p.isVisible('[data-query="客户投诉"]'))
    await p.click('[data-query="客户投诉"]');
  else await home.fill("客户投诉");
  assert.deepEqual(await params(), { ...filters, q: "客户投诉" });
  assert.equal(await count(), 2);
  await noOverflow();
  await p.click("#previewExpand");
  assert.equal(await options.count(), 4);
  assert.deepEqual(await params(), { q: "客户投诉", sort: "name" });
  await options.first().click();
  await p.waitForSelector("#detailDialog[open]");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#detailDialog", { state: "hidden" });
  assert.equal(await y(), 0);
  assert.deepEqual(errors, []);
  await p.close();
  console.log("Visitor search passed", width, height);
}

async function member(browser) {
  const { p, root, data, errors } = await fixture(browser, 390, 844);
  data["/api/favorites"].ids = ["8d"];
  await p.goto(root + "#library?saved=1");
  await p.waitForSelector('#savedFilter[aria-pressed="true"]');
  const input = p.locator("#libraryQuery");
  await input.focus();
  await input.dispatchEvent("compositionstart");
  await input.fill("ke");
  assert.equal(await p.inputValue("#searchInput"), "");
  await input.fill("客户投诉");
  await input.dispatchEvent("compositionend");
  assert.equal(await p.inputValue("#searchInput"), "客户投诉");
  assert.equal(await p.innerText("#resultCount strong"), "1");
  assert.equal(await p.getAttribute(".resource-title", "href"), "#resource=8d");
  await p.reload();
  await p.waitForSelector('#savedFilter[aria-pressed="true"]');
  assert.equal(await input.inputValue(), "客户投诉");
  await p.click(".resource-title");
  await p.waitForSelector("#detailDialog[open] [data-save]");
  assert.deepEqual(errors, []);
  await p.close();
  console.log("Member search, favorite scope, Chinese input and reload passed");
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
      [960, 800],
    ])
      await check(browser, width, height);
    await member(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
