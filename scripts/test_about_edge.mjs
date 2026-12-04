import assert from 'node:assert/strict';
import { edgeBlend } from '../src/dragon/edgeBlend.ts';

for (const height of [600, 720, 844, 900, 1080]) {
  const boundary = height * 0.5, end = boundary + Math.max(120, height * 0.2);
  assert.equal(edgeBlend(0, height), 0);
  assert.equal(edgeBlend(boundary, height), 0);
  assert.equal(edgeBlend(end, height), 1);
  assert.equal(edgeBlend(end + 1000, height), 1);
  let previous = 0;
  for (let y = boundary; y < end; y += 0.25) {
    const weight = edgeBlend(y, height);
    assert(weight >= previous && weight <= 1);
    // Even a 400px edge correction must never jump at the old switch point.
    assert((weight - previous) * 400 < 2);
    previous = weight;
  }
  assert(edgeBlend(boundary + 0.001, height) * 400 < 0.000001);
  assert((1 - edgeBlend(end - 0.001, height)) * 400 < 0.000001);
}
console.log('About boundary regression passed at five viewport heights; original positions are preserved outside the blend interval.');
