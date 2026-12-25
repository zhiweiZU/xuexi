// Local browser tests. All account and resource responses are fixtures.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fixture = require("./catalog-fixture.cjs");

async function check(browser, width, height) {
  const { p, root, data, errors } = await fixture(browser, width, height);
  const user = data["/api/auth/session"].user;
  const catalog = data["/api/resources"];
  const old = "2026-01-11T10:03:00.000Z",
    rev = "2026-03-03T11:43:00.000Z";
  for (const x of catalog.items) {
    x.updatedAt = rev;
    x.version = "v1.0";
  }
  const article = catalog.items.find((x) => x.id === "8d");
  const file = "/api/resources/8d/download";
  Object.assign(article, { file, format: "MD" });
  data[file] = { sample: true };
  data["/api/favorites"] = {
    ids: ["8d", "spc", "iatf"],
    savedAt: { "8d": old, spc: old, iatf: rev },
  };
  data["/api/assessments"].reviews = [
    { levels: { control: 4, system: 3 }, date: rev },
    { levels: { control: 2, system: 3 }, date: old },
  ];
  catalog.completed = ["control", "system"];
  const requests = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/"))
      requests.push([r.method(), r.url().slice(root.length - 1)]);
  });
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("qw-desk-v1:member-a")));
  const close = async (method) => {
    if (method === "escape") await p.keyboard.press("Escape");
    else if (method === "back") await p.goBack();
    else {
      // Click the visible sticky control without Playwright scrolling its original layout box into view.
      const box = await p.locator("#dialogClose").boundingBox();
      await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await p.waitForSelector("#detailDialog", { state: "hidden" });
    await p.waitForFunction(
      () => !document.querySelector("#dialogContent").childElementCount,
    );
  };
  const scroll = async () => {
    await p
      .locator("#detailDialog")
      .evaluate(
        (el) => (el.scrollTop = 0.6 * (el.scrollHeight - el.clientHeight)),
      );
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        ),
    );
  };
  const download = async () => {
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#detailDialog a[download]"),
    ]);
    // The record represents the request even when a file is never saved.
    assert.equal(d.url(), new URL(file, root).href);
    await d.cancel();
  };
  const ready = () => p.waitForSelector("#desk .desk-chart");
  await p.goto(root);
  await p.waitForSelector('#accountButton[data-updates="2"]');
  await p.click("#accountButton");
  await p.click("#myDesk");
  await ready();
  assert.equal(await p.locator("#deskList .desk-empty").count(), 1);
  assert.deepEqual(await p.locator(".desk-chart b").allTextContents(), [
    "1",
    "2",
  ]);
  assert.equal(
    await p.locator('#deskSteps a[href="#growth?skill=control"]').count(),
    0,
  );
  await p.selectOption("#deskRole", "sqe");
  assert.equal(await p.getAttribute("#deskMatrix", "href"), "#matrix?role=sqe");
  await p.click("[data-desk-tab=favorites]");
  assert.equal(await p.locator(".desk-row em").count(), 2);
  await p.click('#deskList .desk-doc[href="#resource=8d"]');
  await p.waitForSelector("#detailDialog[open]");
  await download();
  await scroll();
  await close("button");
  assert.equal(await p.locator(".desk-row em").count(), 1);
  await p.click("#deskSeen");
  assert.equal(await p.getAttribute("#accountButton", "data-updates"), null);
  await p.click("[data-desk-tab=recent]");
  for (const method of ["back", "escape"]) {
    assert(Math.abs((await state()).recent[0].position - 0.6) < 0.02, method);
    const y = await p.evaluate(() => scrollY);
    await p.click(".desk-action[data-resume]");
    await p.waitForSelector("#detailDialog[open]");
    assert(
      Math.abs(
        (await p
          .locator("#detailDialog")
          .evaluate(
            (el) => el.scrollTop / (el.scrollHeight - el.clientHeight),
          )) - 0.6,
      ) < 0.02,
    );
    await close(method);
    assert.equal(await p.evaluate(() => scrollY), y);
  }
  const a = await state();
  assert.equal(a.downloads.length, 1);
  assert.equal(a.recent.length, 1);
  assert(!JSON.stringify(a).includes(article.title));
  await p.reload();
  await ready();
  assert.equal(await p.inputValue("#deskRole"), "sqe");
  assert.equal(await p.getAttribute("#accountButton", "data-updates"), null);
  assert.equal(await p.locator("#desk .desk-action[data-resume]").count(), 1);
  await p.click("#deskSettings summary");
  await p.click("#deskPause");
  const paused = await state();
  assert.equal(paused.paused, true);
  await p.click("#deskList .desk-doc");
  await download();
  await scroll();
  await close("escape");
  assert.deepEqual(await state(), paused);
  p.once("dialog", (d) => d.dismiss());
  await p.click("#deskClear");
  assert.deepEqual(await state(), paused);
  await p.click("#deskPause");
  // A new version must not inherit a scroll offset or an old acknowledgement.
  article.updatedAt = "2026-04-05T12:51:00.000Z";
  article.version = "v2.0";
  await p.reload();
  await ready();
  assert.equal(await p.getAttribute("#accountButton", "data-updates"), "1");
  assert.equal(await p.locator("#desk [data-resume]").count(), 0);
  await p.click("[data-desk-tab=downloads]");
  await p.click('[data-remove="8d"]');
  assert.equal((await state()).downloads.length, 0);
  assert.equal((await state()).recent.length, 1);
  const saved = await state();
  data["/api/auth/session"].user = { ...user, id: "member-b" };
  await p.reload();
  await ready();
  assert.equal(await p.inputValue("#deskRole"), "");
  assert.equal(await p.locator("#deskList .desk-row").count(), 0);
  await p.selectOption("#deskRole", "qc");
  assert.deepEqual(await state(), saved);
  data["/api/auth/session"].user = user;
  await p.reload();
  await ready();
  await p.click("#deskSettings summary");
  p.once("dialog", (d) => d.accept());
  await p.click("#deskClear");
  assert.deepEqual((await state()).recent, []);
  assert.equal((await state()).role, "sqe");
  assert.equal(await p.textContent("[data-desk-tab=favorites] span"), "3");
  assert.equal(await p.locator(".desk-chart b").count(), 2);
  for (const sel of [".study-body", ".study-head", "#deskList", "#desk"])
    assert(
      await p
        .locator(sel)
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      sel,
    );
  assert(
    requests.every(
      ([method, url]) =>
        method === "GET" &&
        [
          "/api/auth/session",
          "/api/resources",
          "/api/favorites",
          "/api/assessments",
          file,
        ].includes(url),
    ),
    JSON.stringify(requests),
  );
  assert.deepEqual(errors, []);
  await p.context().close();
  console.log("Personal desk passed", width, height);
}
async function acrossTabs(browser) {
  const { p, root, errors } = await fixture(browser, 390, 844);
  const other = await p.context().newPage();
  other.setDefaultTimeout(5000);
  other.on("pageerror", (e) => errors.push(e));
  await p.goto(root + "#desk");
  await p.waitForSelector("#deskList .desk-empty");
  await other.goto(root + "#resource=8d");
  await other.waitForSelector("#detailDialog[open]");
  await p.waitForSelector("#deskList .desk-row");
  await p.click("#deskSettings summary");
  await p.click("#deskPause");
  const state = () =>
    other.evaluate(() =>
      JSON.parse(localStorage.getItem("qw-desk-v1:member-a")),
    );
  assert((await state()).paused);
  await other.reload();
  await other.waitForSelector("#detailDialog[open]");
  assert.equal((await state()).recent.length, 1);
  await p.click("#deskPause");
  await other.reload();
  await other.waitForSelector("#detailDialog[open]");
  await other.locator("#detailDialog").evaluate((el) => (el.scrollTop = 120));
  p.once("dialog", (d) => d.accept());
  await p.click("#deskClear");
  await other.locator("#detailDialog").evaluate((el) => (el.scrollTop = 240));
  await other.keyboard.press("Escape");
  await other.waitForSelector("#detailDialog", { state: "hidden" });
  assert.deepEqual((await state()).recent, []);
  assert.deepEqual(errors, []);
  await p.context().close();
  console.log("Cross-tab pause and clear passed");
}
async function unavailableStorage(browser) {
  const { p, root, errors } = await fixture(browser, 390, 844);
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("Storage disabled");
      },
    }),
  );
  await p.goto(root + "#desk");
  await p.waitForSelector("#deskStorage");
  await p.click("#deskSteps .desk-material");
  await p.waitForSelector("#detailDialog[open]");
  await p.keyboard.press("Escape");
  await p.waitForSelector(".desk-row");
  await p.reload();
  await p.waitForSelector(".desk-empty");
  assert.deepEqual(errors, []);
  await p.context().close();
  console.log("Memory-only fallback passed");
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
    await acrossTabs(browser);
    await unavailableStorage(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
