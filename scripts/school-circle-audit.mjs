import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { chromium, firefox, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("tmp/circle-flight-final", { recursive: true });
const reports = [];
for (const [name, engine] of Object.entries({
  chromium,
  firefox,
  webkit,
}).filter(
  ([name]) =>
    !process.env.AUDIT_ENGINES ||
    process.env.AUDIT_ENGINES.split(",").includes(name),
)) {
  const b = await engine.launch({ headless: true });
  try {
    for (const width of process.env.AUDIT_WIDTHS
      ? process.env.AUDIT_WIDTHS.split(",").map(Number)
      : [390, 768, 1440])
      for (const route of ["events", "aboutus"]) {
        const p = await b.newPage({ viewport: { width, height: 900 } });
        await p.goto("http://127.0.0.1:5183/" + route);
        await p
          .locator("canvas[data-dragon-state=ready]")
          .first()
          .waitFor({ timeout: 60000 });
        await p.waitForFunction(
          () =>
            JSON.parse(
              document.querySelector("canvas[data-dragon-waypoints]")?.dataset
                .dragonWaypoints || "[]",
            ).length === 5,
        );
        await p.evaluate(
          async () =>
            (window.qaDragon = (
              await import(
                performance
                  .getEntriesByType("resource")
                  .find((r) =>
                    /\/src\/dragon\/dragon3d\.ts(?:\?|$)/.test(r.name),
                  )?.name || "/src/dragon/dragon3d.ts"
              )
            ).Dragon3D.for(
              document.querySelector("canvas[data-dragon-state]"),
            )),
        );
        const stops = await p
          .locator("canvas[data-dragon-waypoints]")
          .evaluate((c) => JSON.parse(c.dataset.dragonWaypoints));
        assert.deepEqual(
          stops.map((s) => s.order),
          [1, 2, 3, 4, 5],
        );
        const centers = await p
          .locator(".ev-rows .medallion, .sch-path .medallion")
          .evaluateAll((els) =>
            els.map((el) => {
              const r = el.getBoundingClientRect();
              return { x: r.x + r.width / 2, y: r.y + r.height / 2 + scrollY };
            }),
          );
        for (let i = 0; i < 5; i++)
          assert(
            Math.hypot(stops[i].x - centers[i].x, stops[i].y - centers[i].y) <
              0.1,
            "Waypoint must remain on its DOM circle",
          );
        const errors = [];
        for (const stop of stops) {
          await p.evaluate((y) => {
            window.qaScrollAt = performance.now();
            window.qaSettled = 0;
            window.qaLastFrame = -1;
            scrollTo(0, y);
          }, stop.scroll);
          const match = await p
            .waitForFunction(
              (stop) => {
                const d = window.qaDragon;
                if (
                  !d.pose ||
                  d.pose.curve.points.length < 2 ||
                  d.lastFrame <= window.qaScrollAt ||
                  d.lastFrame === window.qaLastFrame
                )
                  return false;
                window.qaLastFrame = d.lastFrame;
                const h = d.pose.curve.getPoint(1),
                  error = Math.hypot(h.x - stop.x, -h.y + scrollY - stop.y);
                window.qaSettled =
                  error < 3 && Math.abs(scrollY - stop.scroll) < 1
                    ? window.qaSettled + 1
                    : 0;
                return window.qaSettled >= 3 ? { error } : false;
              },
              stop,
              { timeout: 30000 },
            )
            .catch(async (error) => {
              console.log(
                await p.evaluate(
                  (stop) => ({
                    stop,
                    y: scrollY,
                    max: document.documentElement.scrollHeight - innerHeight,
                    head: window.qaDragon.pose?.curve.points.at(-1),
                    points: window.qaDragon.points.length,
                    last: window.qaDragon.lastFrame,
                    now: performance.now(),
                    waypoints: document.querySelector(
                      "canvas[data-dragon-waypoints]",
                    ).dataset.dragonWaypoints,
                  }),
                  stop,
                ),
              );
              throw error;
            });
          const error = (await match.jsonValue()).error;
          errors.push(error);
        }
        await p.evaluate((y) => scrollTo(0, y), stops[1].scroll);
        await p.waitForTimeout(400);
        if (name === "chromium" && width === 1440)
          await p.screenshot({
            path: "tmp/circle-flight-final/" + route + ".png",
          });
        reports.push({
          browser: name,
          width,
          route,
          order: stops.map((s) => s.order),
          maxCenterError: Math.max(...errors),
          passed: true,
        });
        await p.close();
        console.log(reports.at(-1));
      }
  } catch (e) {
    reports.push({ browser: name, passed: false, error: e.stack });
  }
  await b.close();
  await writeFile(
    "tmp/circle-flight-final/results.json",
    JSON.stringify(reports, null, 2),
  );
}
if (reports.some((r) => !r.passed)) process.exitCode = 1;
