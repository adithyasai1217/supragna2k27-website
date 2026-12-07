import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium, firefox, webkit, devices } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
const base = process.env.AUDIT_BASE_URL || "http://127.0.0.1:5184";
const output = resolve(process.env.AUDIT_OUTPUT || "tmp/browser-audit-v2");
await mkdir(output, { recursive: true });
const routes = [
  "/",
  "/events",
  "/aboutus",
  "/school-of-engineering",
  "/school-of-science",
  "/school-of-management",
  "/school-of-arts-and-commerce",
  "/school-of-law",
  "/register",
  "/sponsors",
  "/mediaPartners",
  "/brochure",
  "/contact",
];
const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const results = [];
async function enter(page) {
  await page.locator("main h1").waitFor({ state: "attached" });
  const button = page.getByRole("button", { name: "Enter", exact: true });
  if (await button.count()) {
    await button.click();
    await page.locator(".in").waitFor({ state: "detached", timeout: 15000 });
  }
}
async function fillRegistration(page) {
  for (const [label, value] of [
    ["Full name", "Audit Test"],
    ["Email", "audit@example.com"],
    ["College or institution", "Test College"],
    ["Roll number", "QA001"],
    ["Mobile number", "+91 98765 43210"],
  ])
    await page.getByLabel(label, { exact: true }).fill(value);
}
for (const [name, engine] of Object.entries({
  chromium,
  firefox,
  webkit,
}).filter(
  ([name]) =>
    !process.env.AUDIT_ENGINES ||
    process.env.AUDIT_ENGINES.split(",").includes(name),
)) {
  let browser;
  const report = {
    browser: name,
    cases: [],
    errors: [],
    networkFailures: [],
    toolingWarnings: [],
  };
  try {
    browser = await engine.launch({ headless: true });
    report.version = browser.version();
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    let expectedFailure = false;
    let screenshotActive = false;
    page.on("pageerror", (error) => {
      if (!expectedFailure) report.errors.push(error.message);
    });
    page.on("console", (message) => {
      if (message.type() === "error" && !expectedFailure) {
        if (
          screenshotActive &&
          name === "webkit" &&
          message.text().includes("Refused to apply a stylesheet")
        )
          report.toolingWarnings.push(message.text());
        else report.errors.push(message.text());
      }
    });
    page.on("response", (response) => {
      if (response.status() >= 400 && !expectedFailure)
        report.networkFailures.push({
          url: response.url(),
          status: response.status(),
        });
    });
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: "domcontentloaded" });
      await page.locator("main h1").waitFor({ state: "attached" });
      if (route === "/") await enter(page);
      if (route === "/events") await page.locator(".ce-card").first().waitFor();
      if (["/", "/events", "/aboutus"].includes(route))
        await page
          .locator('canvas[data-dragon-state=\"ready\"]')
          .first()
          .waitFor({ timeout: 60000 });
      const sizes = [];
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        sizes.push(
          await page.evaluate(() => ({
            width: innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            overflow: document.documentElement.scrollWidth > innerWidth,
            missingImages: [...document.images]
              .filter(
                (image) =>
                  image.complete &&
                  !image.naturalWidth &&
                  image.getAttribute("src"),
              )
              .map((image) => image.getAttribute("src")),
          })),
        );
      }
      report.cases.push({ route, sizes });
      console.log(
        JSON.stringify({ browser: name, route, checkedWidths: sizes.length }),
      );
      if (route.startsWith("/school-")) {
        const cards = await page.locator(".sc-card").count();
        for (let i = 0; i < cards; i++) {
          await page.locator(".sc-card").nth(i).click();
          assert(await page.locator("dialog[open]").getAttribute("aria-label"));
          await page.locator("dialog[open]").press("Escape");
        }
        report.cases.push({ departmentDialogs: cards, route });
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + "/events");
    await page
      .locator('canvas[data-dragon-state="ready"]')
      .first()
      .waitFor({ timeout: 60000 });
    await page
      .getByRole("searchbox", { name: "Find an event" })
      .fill("Corporate Chanakya");
    await page.getByRole("link", { name: /Corporate Chanakya/ }).click();
    assert.match(
      await page.locator("dialog[open]").innerText(),
      /Graduates and postgraduates/,
    );
    await page
      .getByRole("button", { name: "Register for Corporate Chanakya" })
      .click();
    await page.waitForURL(/event=mba-1/);
    assert.match(
      await page.locator(".rg-main > .fineprint").innerText(),
      /Corporate Chanakya/i,
    );
    await page.goto(base + "/register?pass=1-day");
    await page.getByRole("button", { name: /Create payment summary/ }).click();
    assert.equal(await page.locator(".rg-err").count(), 6);
    await page
      .getByLabel("Which day?")
      .selectOption({ label: "Day 1 · 19 February" });
    await fillRegistration(page);
    await page.getByRole("button", { name: /Create payment summary/ }).click();
    const reference = await page.locator(".rg-reference").innerText();
    let link = new URL(await page.locator("a.pay-app").getAttribute("href"));
    assert.equal(link.searchParams.get("am"), "300.00");
    assert.equal(link.searchParams.get("tr"), reference);
    assert.match(
      await page.locator(".rg-done").innerText(),
      /Payment not verified/i,
    );
    await page.getByRole("button", { name: "Edit details" }).click();
    await page.getByRole("button", { name: /Create payment summary/ }).click();
    assert.equal(await page.locator(".rg-reference").innerText(), reference);
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download summary" }).click();
    const download = await downloadPromise;
    await download.saveAs(resolve(output, name + "-unverified-summary.png"));
    await page.goto(base + "/register?pass=2-days");
    await fillRegistration(page);
    await page.getByRole("button", { name: /Create payment summary/ }).click();
    link = new URL(await page.locator("a.pay-app").getAttribute("href"));
    assert.equal(link.searchParams.get("am"), "500.00");
    report.cases.push({
      registration:
        "300/500, form errors, context, edit reference and PNG download passed",
    });
    await page.goto(base + "/contact");
    await page.getByRole("link", { name: "Events", exact: true }).click();
    await page.waitForURL(/\/events$/);
    await page.locator(".tx").waitFor({ state: "detached" });
    await page.goBack();
    await page.waitForURL(/\/contact$/);
    await page.goForward();
    await page.waitForURL(/\/events$/);
    await page.reload();
    await page.locator(".ce-card").first().waitFor();
    await page
      .locator('canvas[data-dragon-state="ready"]')
      .first()
      .waitFor({ timeout: 60000 });
    report.cases.push({
      navigation: "primary transition, history and refresh passed",
    });
    // Native GPU context loss/restoration on the actual dragon canvas.
    await page.goto(base + "/aboutus");
    await page
      .locator('canvas[data-dragon-state="ready"]')
      .first()
      .waitFor({ timeout: 45000 });
    const extension = await page
      .locator('canvas[data-dragon-state="ready"]')
      .first()
      .evaluate((canvas) => {
        const gl = canvas.getContext("webgl2");
        const extension = gl?.getExtension("WEBGL_lose_context");
        if (!extension) return false;
        extension.loseContext();
        setTimeout(() => extension.restoreContext(), 1200);
        return true;
      });
    if (extension) {
      await page.locator("img.dragon-fallback").waitFor({ state: "visible" });
      await page
        .locator('canvas[data-dragon-state="ready"]')
        .first()
        .waitFor({ timeout: 15000 });
      await page.locator("img.dragon-fallback").waitFor({ state: "detached" });
    }
    report.cases.push({
      contextLoss: extension
        ? "native loss and restoration passed"
        : "extension unavailable",
    });
    screenshotActive = true;
    await page.screenshot({ path: resolve(output, name + "-about.png") });
    screenshotActive = false;
    await context.close();
    for (const [fault, init] of [
      [
        "no-webgl",
        () => {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return /webgl/i.test(type)
              ? null
              : original.call(this, type, ...args);
          };
        },
      ],
      ["model-failure", null],
      ["renderer-chunk-failure", null],
      ["three-chunk-failure", null],
      ["reduced-motion", null],
    ]) {
      const faultContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
        ...(fault === "reduced-motion" ? { reducedMotion: "reduce" } : {}),
      });
      if (init) await faultContext.addInitScript(init);
      if (fault === "model-failure")
        await faultContext.route("**/models/red-chinese-dragon.glb*", (route) =>
          route.fulfill({ status: 404, body: "" }),
        );
      if (fault === "renderer-chunk-failure")
        await faultContext.route("**/assets/DragonTrail-*.js", (route) =>
          route.fulfill({ status: 404, body: "" }),
        );
      if (fault === "three-chunk-failure")
        await faultContext.route("**/assets/dragon3d-*.js", (route) =>
          route.fulfill({ status: 404, body: "" }),
        );
      const faultPage = await faultContext.newPage();
      await faultPage.goto(base + (fault === "no-webgl" ? "/" : "/aboutus"));
      if (fault === "no-webgl") await enter(faultPage);
      if (fault !== "reduced-motion")
        await faultPage
          .locator("img.dragon-fallback")
          .waitFor({ timeout: 45000 });
      await faultPage
        .getByRole("link", { name: "Contact", exact: true })
        .click();
      await faultPage.waitForURL(/\/contact$/);
      await faultPage
        .locator(".tx")
        .waitFor({ state: "detached", timeout: 30000 });
      await faultPage
        .locator("main h1")
        .filter({ hasText: /Write to us/i })
        .waitFor({ state: "visible", timeout: 15000 });
      report.cases.push({ fault, usable: true });
      await faultContext.close();
    }
    await browser.close();
    report.passed =
      report.errors.length === 0 &&
      report.networkFailures.length === 0 &&
      report.cases
        .filter((c) => c.sizes)
        .every((c) =>
          c.sizes.every((s) => !s.overflow && !s.missingImages.length),
        );
  } catch (error) {
    report.passed = false;
    report.failure = error.stack;
    await browser?.close();
  }
  results.push(report);
  await writeFile(
    resolve(output, "results.json"),
    JSON.stringify(results, null, 2),
  );
  console.log(
    JSON.stringify({
      browser: name,
      passed: report.passed,
      cases: report.cases.length,
      failure: report.failure,
      errors: report.errors.slice(0, 5),
      networkFailures: report.networkFailures.slice(0, 5),
    }),
  );
}
// Explicit touch/device emulation, not physical devices.
for (const [name, engine, device] of process.env.AUDIT_ENGINES
  ? []
  : [
      ["android", chromium, devices["Pixel 7"]],
      ["iphone", webkit, devices["iPhone 13"]],
    ]) {
  let browser;
  try {
    browser = await engine.launch({ headless: true });
    const context = await browser.newContext({ ...device });
    const page = await context.newPage();
    await page.goto(base + "/");
    await enter(page);
    await page
      .locator('canvas[data-dragon-state="ready"]')
      .first()
      .waitFor({ timeout: 45000 });
    await page.screenshot({ path: resolve(output, name + "-home.png") });
    await page.goto(base + "/register?pass=1-day");
    await page
      .getByLabel("Which day?")
      .selectOption({ label: "Day 1 · 19 February" });
    await fillRegistration(page);
    await page.getByRole("button", { name: /Create payment summary/ }).tap();
    assert.equal(
      new URL(
        await page.locator("a.pay-app").getAttribute("href"),
      ).searchParams.get("am"),
      "300.00",
    );
    results.push({ device: name, emulation: true, passed: true });
    await browser.close();
  } catch (error) {
    results.push({
      device: name,
      emulation: true,
      passed: false,
      error: error.message,
    });
    await browser?.close();
  }
}
await writeFile(
  resolve(output, "results.json"),
  JSON.stringify(results, null, 2),
);
if (results.some((result) => !result.passed)) process.exitCode = 1;
