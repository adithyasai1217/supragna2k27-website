import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mobileBodyWidth, mobileFlightLane, mobileFlightStep, mobileTransitionWidth } from '../src/dragon/mobileFlight.ts';
import { transitionFlight } from '../src/transition/flight.ts';

test('phone scroll lanes make broad reversible S turns with room for the head', () => {
  for (const viewport of [320, 375, 390, 430, 760]) {
    const xs = Array.from({ length: 101 }, (_, i) => mobileFlightLane(i * 24, viewport, 844));
    assert(Math.max(...xs) - Math.min(...xs) > viewport * 0.46);
    assert(xs.every(x => x >= viewport * 0.32 && x <= viewport * 0.82));
    assert(xs.slice(1).every((x, i) => Math.abs(x - xs[i]) < viewport * 0.04));
    assert.deepEqual([...xs].reverse(), Array.from({ length: 101 }, (_, i) => mobileFlightLane((100 - i) * 24, viewport, 844)));
    assert(mobileBodyWidth(viewport) >= 40 && mobileBodyWidth(viewport) <= 60);
  }
});

test('phone crossing stays shallow, advances continuously and clears the complete tail', () => {
  for (const viewport of [320, 375, 390, 430, 760]) {
    const width = mobileTransitionWidth(viewport), body = width * 15.9;
    const { path, start, end } = transitionFlight(viewport, 844, body, width * 3);
    assert(path.at(start).x <= -width * 3 + 0.01);
    assert(path.at(end - body).x >= viewport + width * 3 - 0.01);
    const visible = path.pts.filter(p => p.x >= 0 && p.x <= viewport);
    assert(visible.every(p => Math.abs(p.y - 844 * 0.52) < viewport * 0.13));
    assert(visible.slice(1).every((p, i) => p.x > visible[i].x));
  }
});

test('a first-frame stall cannot consume a phone crossing in one frame', () => {
  assert.equal(mobileFlightStep(2400), 50);
  assert.equal(mobileFlightStep(-1), 0);
  assert.equal(mobileFlightStep(1000 / 60), 1000 / 60);
  let elapsed = mobileFlightStep(2400);
  assert(elapsed < 1500 * 0.04);
  for (let frame = 0; frame < 90; frame++) elapsed += mobileFlightStep(1000 / 60);
  assert(elapsed >= 1500);
});
