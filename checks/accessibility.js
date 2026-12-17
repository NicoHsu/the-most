import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const server = spawn(process.execPath, ["server.js", "--demo"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "0", BASE_PATH: "", DB_PATH: ":memory:" },
});
let browser;
try {
  const [msg] = await once(server.stdout, "data");
  const port = String(msg).match(/port: (\d+)/)[1];
  browser = await chromium.launch();
  const page = await browser.newPage({ bypassCSP: true });
  page.setDefaultTimeout(5000);
  await page.clock.install();
  const requests = [];
  page.on("request", (req) => requests.push(new URL(req.url()).pathname));
  await page.goto("http://127.0.0.1:" + port);
  await page.waitForSelector(".like");
  const main = page.getByRole("main");
  assert.equal(await main.count(), 1);
  assert.equal(await main.getByRole("heading", { level: 1 }).count(), 1);
  const brand = page.getByRole("link", { name: "THE MOST", exact: true });
  assert.equal(await brand.locator("svg").getAttribute("aria-hidden"), "true");
  await page.addScriptTag({ path: fileURLToPath(import.meta.resolve("axe-core/axe.min.js")) });
  async function scan() {
    const issues = await page.evaluate(async () => {
      const { violations } = await axe.run({
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      return violations.map(({ id, nodes }) => [id, nodes.map(n => n.target)]);
    });
    assert.deepEqual(issues, []);
  }
  await scan();
  const category = page.locator('[data-cat="1"]');
  await category.press("Enter");
  assert.equal(await category.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator("#filters :focus").getAttribute("data-cat"), "1");
  const vote = page.locator(".like").first();
  const id = await vote.getAttribute("data-id");
  const before = await vote.getAttribute("aria-pressed");
  await vote.press("Space");
  await page.waitForSelector(`.like[data-id="${id}"]:focus[aria-pressed="${before !== "true"}"]:not([aria-disabled])`);
  await page.locator("#post").press("Enter");
  await page.getByRole("dialog", { name: "匿名投稿" }).waitFor();
  await scan();
  await page.keyboard.press("Escape");
  await page.waitForSelector("#post:focus");
  await page.locator("#statsLink").press("Enter");
  await page.waitForSelector('#statsLink[aria-current="page"]');
  await scan();
  await page.getByRole("button", { name: "暫停自動更新" }).press("Enter");
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  requests.length = 0;
  await page.clock.fastForward(31000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  assert.deepEqual(requests, []);
  await page.clock.resume();
  await page.locator("#wallLink").press("Enter");
  await page.waitForSelector('#wallLink[aria-current="page"]');
  await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/vote")),
    vote.press("Enter"),
    page.waitForResponse(r => r.url().endsWith("/words")),
  ]);
  await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/words")),
    page.waitForResponse(r => r.url().endsWith("/online")),
    page.getByRole("button", { name: "恢復自動更新" }).press("Enter"),
  ]);
  for (const width of [921, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width));
  }
  await scan();
  // Hold the initial load while the tab becomes visible and updates are paused.
  const delayed = await browser.newPage({ viewport: { width: 375, height: 500 } });
  delayed.setDefaultTimeout(5000);
  const gate = Promise.withResolvers();
  await delayed.clock.install();
  const started = delayed.waitForRequest("**/words");
  await delayed.route("**/words", async (route) => {
    await gate.promise;
    await route.continue();
  });
  await delayed.goto("http://127.0.0.1:" + port);
  await started;
  await delayed.clock.pauseAt(new Date(Date.now() + 1000));
  await delayed.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await delayed.locator("#updates").click();
  gate.resolve();
  await delayed.waitForSelector(".like");
  await delayed.unrouteAll({ behavior: "wait" });
  await Promise.all([
    delayed.waitForResponse(r => r.url().endsWith("/words")),
    delayed.locator("#updates").click(),
  ]);

  // Change the data without changing the layout or the ranking.
  let revision = 0;
  await delayed.route("**/words", async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    json.words[0].created += ++revision;
    await route.fulfill({ response, json });
  });
  for (const selector of ["#cards .like", "#stats a"]) {
    if (selector === "#stats a") await delayed.locator("#statsLink").click();
    const target = delayed.locator(selector).first();
    await target.focus();
    const original = await target.elementHandle();
    const y = await delayed.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
      return scrollY;
    });
    assert.ok(await target.evaluate(el => el.getBoundingClientRect().bottom < 0));
    await delayed.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await original.waitForElementState("hidden");
    assert.ok(await target.evaluate(el => el === document.activeElement));
    assert.equal(await delayed.evaluate(() => scrollY), y, selector);
  }
  // A stale success or error must not overwrite the count obtained on resume.
  for (const status of [200, 503]) {
    const release = Promise.withResolvers();
    let first = true;
    await delayed.route("**/online", async route => {
      if (first) {
        first = false;
        await release.promise;
        await route.fulfill({ status, json: { count: 1 } });
      } else {
        await route.fulfill({ json: { count: status } });
      }
    });
    const request = delayed.waitForRequest("**/online");
    const previous = delayed.evaluate(() => presence());
    await request;
    await delayed.locator("#updates").click();
    await delayed.locator("#updates").click();
    await delayed.locator("#online").filter({ hasText: String(status) }).waitFor();
    release.resolve();
    await previous;
    assert.equal(await delayed.innerText("#online"), String(status));
    assert.equal(await delayed.innerText("#live b"), "LIVE");
    await delayed.unroute("**/online");
  }

  // A failed poll from before pause must not report an error after a successful resume.
  const releasePoll = Promise.withResolvers();
  await delayed.route("**/words", async route => {
    await releasePoll.promise;
    await route.fulfill({ status: 503 });
  }, { times: 1 });
  const pendingPoll = delayed.waitForRequest("**/words");
  const previousPoll = delayed.evaluate(() => syncWords());
  await pendingPoll;
  await delayed.locator("#updates").click();
  await Promise.all([
    delayed.waitForResponse("**/words"),
    delayed.locator("#updates").click(),
  ]);
  releasePoll.resolve();
  await previousPoll;
  assert.ok(await delayed.locator("#toast").isHidden());

  // Move a visible keyboard target from last place to first.
  await delayed.unroute("**/words");
  await delayed.setViewportSize({ width: 375, height: 250 });
  for (const selector of ["#stats a", "#cards .like", "#cards .copy"]) {
    if (selector === "#cards .like") await delayed.locator("#wallLink").click();
    const links = delayed.locator(selector);
    const last = links.last();
    await last.waitFor();
    const key = selector === "#stats a" ? "href" : selector === "#cards .like" ? "data-id" : "data-copy";
    const value = await last.getAttribute(key);
    const word = Number(value.replace("#word-", ""));
    await last.evaluate(el => el.scrollIntoView({ block: "center" }));
    await last.focus();
    assert.ok(await last.evaluate(el => el === document.activeElement), selector);
    await delayed.route("**/words", async route => {
      const response = await route.fetch();
      const json = await response.json();
      json.words.find(w => w.id === word).total = 999;
      await route.fulfill({ response, json });
    }, { times: 1 });
    await delayed.evaluate(() => refresh(false, true));
    assert.equal(await links.first().getAttribute(key), value);
    assert.ok(await links.first().evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el === document.activeElement && rect.top >= 0 && rect.bottom <= innerHeight;
    }), selector);
  }
  console.log("Accessibility checks passed");
} finally {
  server.kill();
  await browser?.close();
}
