import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

test('baked stage assets match their source revision and verified lossless output', async () => {
  const manifest = JSON.parse(await readFile('scripts/assets/intro-raster-manifest.json', 'utf8'));
  for (const entry of manifest) {
    const source = entry.target.endsWith('torii.webp') ? 'public/images/torii.svg' : 'scripts/assets/intro-grain.svg';
    const hash = data => createHash('sha256').update(data).digest('hex');
    assert.equal(hash(await readFile(source)), entry.sourceSha256, 'Regenerate after editing source artwork');
    const output = await readFile(entry.target);
    assert.equal(hash(output), entry.assetSha256);
    const metadata = await sharp(output).metadata();
    assert.equal(metadata.width, entry.width); assert.equal(metadata.height, entry.height);
    assert.equal(entry.visibleRgbaIdentical, true);
  }
  assert.equal((await sharp('public/favicon.png').metadata()).width, 64);
  const logo = await sharp('public/images/japanese-v2/logo-620.webp').metadata();
  assert.equal(logo.width, 620); assert.equal(logo.height, 310);
});
