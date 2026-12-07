import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { chromium, devices } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ ...devices["Pixel 7"] });
const page = await context.newPage();
const session = await context.newCDPSession(page);
await session.send("Network.enable");
await session.send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 150,
  downloadThroughput: 200000,
  uploadThroughput: 84000,
  connectionType: "cellular3g",
});
await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await page.addInitScript(() => {
  window.__qaLongTasks = [];
  new PerformanceObserver((list) =>
    window.__qaLongTasks.push(
      ...list
        .getEntries()
        .map((e) => ({ start: e.startTime, duration: e.duration })),
    ),
  ).observe({ type: "longtask", buffered: true });
});
const requests = [];
page.on("request", (r) => {
  if (r.url().includes(".glb")) requests.push(r.url());
});
const start = Date.now();
console.log("Loading emulated Android: 4x CPU, 1.6 Mbps down, 150ms latency");
await page.goto("http://127.0.0.1:5184/", { timeout: 90000 });
await page.locator("main h1").waitFor({ state: "attached" });
await page.waitForFunction(
  () => getComputedStyle(document.querySelector(".in-title")).opacity === "1",
  { timeout: 30000 },
);
const introReady = Date.now() - start;
const click = await page.evaluate(() => performance.now());
await page.getByRole("button", { name: "Enter", exact: true }).tap();
console.log(
  "Entered; waiting for unchanged high-detail GLB on throttled network",
);
await page
  .locator('canvas[data-dragon-state="ready"]')
  .first()
  .waitFor({ timeout: 150000 });
const ready = await page.evaluate(() => performance.now());
await page.waitForTimeout(1000);
const tasks = await page.evaluate(() => window.__qaLongTasks);
await writeFile(
  "tmp/slow-device-v2-progress.json",
  JSON.stringify(
    { introReady, clickToModelReadyMs: ready - click, tasks, requests },
    null,
    2,
  ),
);
console.log({ introReady, clickToModelReadyMs: ready - click });
await page.getByRole("link", { name: "Contact", exact: true }).tap();
console.log(
  "Tapped Contact",
  await page.evaluate(() => ({
    url: location.href,
    hidden: document.hidden,
    phase: document.querySelector(".tx")?.getAttribute("data-phase"),
    h1: document.querySelector("main h1")?.textContent,
  })),
);
try {
  await page
    .locator("main h1")
    .filter({ hasText: /Write to us/i })
    .waitFor({ timeout: 45000 });
} catch (error) {
  const state = await page.evaluate(() => ({
    url: location.href,
    hidden: document.hidden,
    phase: document.querySelector(".tx")?.getAttribute("data-phase"),
    h1: document.querySelector("main h1")?.textContent,
    body: document.body.innerText.slice(0, 1500),
  }));
  await writeFile(
    "tmp/slow-device-v2-failure.json",
    JSON.stringify({ state, error: error.message }, null, 2),
  );
  console.log(state);
  await browser.close();
  throw error;
}
await page.getByRole("link", { name: "About", exact: true }).tap();
await page
  .locator("main h1")
  .filter({ hasText: /Talent/i })
  .waitFor({ timeout: 30000 });
await page
  .locator('canvas[data-dragon-state="ready"]')
  .first()
  .waitFor({ timeout: 30000 });
assert.equal(requests.length, 1);
await page.getByRole("link", { name: "Home", exact: true }).tap();
await page.waitForURL("http://127.0.0.1:5184/");
await page.locator(".tx").waitFor({ state: "detached", timeout: 45000 });
await page.locator(".sakura-canvas").waitFor({ state: "attached" });
const reducedStart = Date.now();
await page.emulateMedia({ reducedMotion: "reduce" });
await page.waitForFunction(
  () => {
    const c = document.querySelector(".sakura-canvas");
    return (
      matchMedia("(prefers-reduced-motion: reduce)").matches &&
      c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height)
        .data.every((v, i) => i % 4 !== 3 || v === 0)
    );
  },
  null,
  { timeout: 15000 },
);
const reducedClearMs = Date.now() - reducedStart;
const first = await page
  .locator(".sakura-canvas")
  .evaluate((c) => c.toDataURL());
await page.waitForTimeout(200);
assert.equal(
  await page.locator(".sakura-canvas").evaluate((c) => c.toDataURL()),
  first,
);
await page.locator(".sakura-canvas").evaluate((c) => {
  c.dataset.qaFrames = "0";
  const ctx = c.getContext("2d");
  const original = ctx.clearRect.bind(ctx);
  ctx.clearRect = (...args) => {
    c.dataset.qaFrames = String(Number(c.dataset.qaFrames) + 1);
    return original(...args);
  };
});
await page.emulateMedia({ reducedMotion: "no-preference" });
await page.waitForFunction(
  () => Number(document.querySelector(".sakura-canvas").dataset.qaFrames) > 1,
  null,
  { timeout: 15000 },
);
const report = {
  emulation: "Pixel 7, not a physical device",
  cpuSlowdown: 4,
  network: { downloadBytesPerSecond: 200000, latencyMs: 150 },
  introFullyOpaqueMs: introReady,
  clickToModelReadyMs: ready - click,
  modelRequests: requests.length,
  maxPostEntryLongTaskMs: Math.max(
    0,
    ...tasks.filter((t) => t.start >= click).map((t) => t.duration),
  ),
  reducedClearMs,
  sakuraDynamicReducedMotion: true,
  sakuraResumes: true,
  spaNavigationPassed: true,
  longTasks: tasks,
};
await writeFile("tmp/slow-device-v2.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
