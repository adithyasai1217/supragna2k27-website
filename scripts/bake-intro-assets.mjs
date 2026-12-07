import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE)).href
    : "playwright"
);
import sharp from "sharp";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const grain = await readFile("scripts/assets/intro-grain.svg", "utf8");
const gate = await readFile("public/images/torii.svg", "utf8");
await mkdir("public/images/intro", { recursive: true });
const report = [];
for (const [name, svg, width, height] of [
  ["torii", gate, 1000, 1300],
  ["grain", grain, 160, 160],
]) {
  const data = await page.evaluate(
    async ({ svg, width, height }) => {
      const image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(image, 0, 0, width, height);
      return canvas.toDataURL("image/png").split(",")[1];
    },
    { svg, width, height },
  );
  const png = Buffer.from(data, "base64");
  const target = `public/images/intro/${name}.${name === "torii" ? "webp" : "png"}`;
  const result =
    name === "torii"
      ? await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer()
      : await sharp(png).png({ compressionLevel: 9 }).toBuffer();
  const original = await sharp(png).ensureAlpha().raw().toBuffer(),
    decoded = await sharp(result).ensureAlpha().raw().toBuffer();
  let invisibleRGBChanges = 0;
  for (let i = 0; i < original.length; i += 4) {
    if (original[i + 3] !== decoded[i + 3])
      throw Error(name + " changed alpha");
    if (original[i + 3] === 0) {
      if (!original.subarray(i, i + 3).equals(decoded.subarray(i, i + 3)))
        invisibleRGBChanges++;
    } else if (!original.subarray(i, i + 4).equals(decoded.subarray(i, i + 4)))
      throw Error(name + " changed visible RGBA pixels");
  }
  await writeFile(target, result);
  report.push({
    target,
    width,
    height,
    bytes: result.length,
    sourceSha256: createHash("sha256").update(svg).digest("hex"),
    assetSha256: createHash("sha256").update(result).digest("hex"),
    visibleRgbaIdentical: true,
    invisibleRGBChanges,
  });
}
await browser.close();
await writeFile(
  "scripts/assets/intro-raster-manifest.json",
  JSON.stringify(report, null, 2),
);
console.log(report);
