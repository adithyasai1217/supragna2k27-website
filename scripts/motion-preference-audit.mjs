import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { chromium, firefox, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
import { writeFile } from "node:fs/promises";
const results = [];
for (const [name, engine] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await engine.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return /webgl/i.test(type) ? null : original.call(this, type, ...args);
      };
      window.qaEvents = [];
      matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
        "change",
        (e) => window.qaEvents.push(e.matches),
      );
    });
    await context.route("**/*.glb*", (r) =>
      r.fulfill({ status: 404, body: "" }),
    );
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:5184/");
    await page.getByRole("button", { name: "Enter", exact: true }).click();
    await page.locator(".in").waitFor({ state: "detached" });
    await page
      .locator(".sakura-canvas")
      .evaluate((c) => c.getContext("2d").fillRect(0, 0, 5, 5));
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
      { timeout: 10000 },
    );
    await page.locator(".sakura-canvas").evaluate((c) => {
      c.dataset.qaFrames = "0";
      const ctx = c.getContext("2d"),
        original = ctx.clearRect.bind(ctx);
      ctx.clearRect = (...args) => {
        c.dataset.qaFrames = String(Number(c.dataset.qaFrames) + 1);
        return original(...args);
      };
    });
    await page.waitForTimeout(200);
    const paused = await page
      .locator(".sakura-canvas")
      .getAttribute("data-qa-frames");
    if (paused !== "0") throw Error("Frames while reduced");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(
      () =>
        Number(document.querySelector(".sakura-canvas").dataset.qaFrames) > 1,
    );
    results.push({
      name,
      passed: true,
      events: await page.evaluate(() => window.qaEvents),
    });
  } catch (e) {
    results.push({ name, passed: false, error: e.message });
  }
  await browser.close();
}
await writeFile("tmp/motion-results.json", JSON.stringify(results, null, 2));
console.log(results);
if (results.some((x) => !x.passed)) process.exitCode = 1;
