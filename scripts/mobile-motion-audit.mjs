import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { chromium, firefox, webkit, devices } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("tmp/mobile-motion-final", { recursive: true });
const reports = [];
for (const [name, engine, device] of [
  ["chromium", chromium, devices["Pixel 7"]],
  [
    "firefox",
    firefox,
    { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  ],
  ["webkit", webkit, devices["iPhone 13"]],
]) {
  const b = await engine.launch({ headless: true });
  const report = { name, emulation: true, errors: [], samples: [] };
  try {
    const p = await b.newPage({ ...device });
    await p.addInitScript(() => {
      window.motionFrames = [];
      const watch = (now) => {
        const el = document.querySelector(".tx");
        if (el?.dataset.phase === "opening" && el.dataset.flightProgress)
          window.motionFrames.push({
            at: now,
            progress: Number(el.dataset.flightProgress),
            ready: el.dataset.flightReady,
          });
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    p.on("pageerror", (e) => report.errors.push(e.message));
    await p.goto("http://127.0.0.1:5184/");
    await p.getByRole("button", { name: "Enter", exact: true }).click();
    await p.locator(".in").waitFor({ state: "detached" });
    await p
      .locator("canvas[data-dragon-state=ready]")
      .first()
      .waitFor({ timeout: 60000 });
    await p.waitForTimeout(800);
    for (const y of [0, 900, 1800, 2500, 1800]) {
      await p.evaluate((y) => scrollTo(0, y), y);
      await p.waitForTimeout(300);
      const box = await p.evaluate(() => ({
        y: scrollY,
        overflow: document.documentElement.scrollWidth > innerWidth,
        ready: document.querySelector("canvas[data-dragon-state]")?.dataset
          .dragonState,
      }));
      assert(!box.overflow);
      assert.equal(box.ready, "ready");
      report.samples.push(box);
      if (name === "chromium" && y === 1800)
        await p.screenshot({ path: "tmp/mobile-motion-final/scroll-1800.png" });
    }
    await p.getByRole("link", { name: "Contact", exact: true }).click();
    await p.waitForFunction(
      () =>
        Number(document.querySelector(".tx")?.dataset.flightProgress) >= 0.28,
      null,
      { timeout: 60000 },
    );
    const gate = await p
      .locator(".tx-gate")
      .evaluate((el) => ({
        opacity: Number(getComputedStyle(el).opacity),
        progress: Number(el.closest(".tx").dataset.flightProgress),
      }));
    if (gate.progress < 0.5)
      assert(
        gate.opacity > 0.5,
        "Gate must remain visible during the first half of the flight",
      );
    report.gate = gate;
    if (name === "chromium") {
      const session = await p.context().newCDPSession(p);
      await session.send("Debugger.enable");
      await session.send("Debugger.pause");
      try {
        const shot = await session.send("Page.captureScreenshot", {
          format: "png",
        });
        await writeFile(
          "tmp/mobile-motion-final/transition.png",
          Buffer.from(shot.data, "base64"),
        );
      } finally {
        await session.send("Debugger.resume");
        await session.detach();
      }
    }
    await p.waitForURL(/\/contact$/, { timeout: 60000 });
    await p.locator(".tx").waitFor({ state: "detached", timeout: 60000 });
    await p
      .locator("main h1")
      .filter({ hasText: /Write to us/i })
      .waitFor();
    const frames = await p.evaluate(() => window.motionFrames);
    assert(
      frames.length >= 15,
      "The visible crossing must contain multiple rendered frames",
    );
    assert(frames.every((f) => f.ready === "true"));
    assert(
      frames.slice(1).every((f, i) => f.progress - frames[i].progress <= 0.035),
    );
    report.transition = {
      frames: frames.length,
      min: Math.min(...frames.map((f) => f.progress)),
      max: Math.max(...frames.map((f) => f.progress)),
      largestStep: Math.max(
        ...frames.slice(1).map((f, i) => f.progress - frames[i].progress),
      ),
    };
    assert.equal(report.errors.length, 0);
    report.passed = true;
  } catch (e) {
    report.passed = false;
    report.failure = e.stack;
  }
  await b.close();
  reports.push(report);
  await writeFile(
    "tmp/mobile-motion-final/results.json",
    JSON.stringify(reports, null, 2),
  );
  console.log(report);
}
if (reports.some((r) => !r.passed)) process.exitCode = 1;
