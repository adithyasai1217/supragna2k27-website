import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Path, ctrlLength } from '../src/dragon/path.ts';
import { circleApproach, circleBridge, circleExit, circleSpine } from '../src/dragon/schoolCircleFlight.ts';

test('guided head visits every real circle center in displayed order', () => {
  for (const viewport of [320, 390, 760, 1024, 1440, 1920]) {
    for (const horizontal of [false, true]) {
      const anchors = Array.from({ length: 5 }, (_, i) => ({
        x: horizontal ? viewport * (0.12 + i * 0.19) : viewport * (i % 2 ? 0.8 : 0.2),
        y: horizontal ? 1400 + [-10, 90, 110, 70, -30][i] : 1400 + i * 300,
      }));
      const points = [{ x: anchors[0].x - 400, y: anchors[0].y }], indices = [];
      for (const [i, point] of anchors.entries()) {
        if (!horizontal && i) points.push(...circleBridge(anchors[i - 1], point));
        indices.push(points.length); points.push(point);
      }
      points.push({ x: anchors.at(-1).x + 400, y: anchors.at(-1).y + 400 });
      const path = new Path(points), width = viewport < 761 ? 44 : 100;
      for (const [i, index] of indices.entries()) {
        const distance = ctrlLength(path, index, 24);
        const spine = circleSpine(path, distance, width * 16, width);
        assert(Math.hypot(spine.at(-1).x - anchors[i].x, spine.at(-1).y - anchors[i].y) < 0.001);
        assert(spine.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
        if (i) assert(distance > ctrlLength(path, indices[i - 1], 24));
        assert.deepEqual(circleSpine(path, distance, width * 16, width, 0), path.glide(distance - width * 16, distance, width * 0.24, width * 2.5));
      }
    }
  }
});

test('About leaves the last circle outside the row before returning toward the committee', () => {
  const from = { x: 1236, y: 1888 }, to = { x: 204, y: 2500 };
  const exit = circleExit(from, to, 1440, 144);
  assert(exit[0].x > 1440 && exit[1].x > 1440);
  assert(exit[1].y > from.y + 300);
  assert(exit.every((p, i) => p.y >= (i ? exit[i - 1].y : from.y)));
});

test('a long Events catalogue cannot fold the spline back at the first or final circle', () => {
  for (const width of [768, 1024, 1440, 1920]) {
    const body = Math.max(68, Math.min(144, width * 0.105));
    const anchors = Array.from({ length: 5 }, (_, i) => ({ x: width * (i % 2 ? 0.85 : 0.15), y: 5000 + i * 302 }));
    const start = { x: width * 0.8, y: 300 }, end = { x: width * 0.3, y: 6800 };
    const points = [start, ...circleApproach(start, anchors[0], body), anchors[0]];
    for (let i = 1; i < anchors.length; i++) points.push(...circleBridge(anchors[i - 1], anchors[i]), anchors[i]);
    points.push(...circleApproach(anchors.at(-1), end, body), end);
    const path = new Path(points);
    assert(path.pts.slice(1).every((point, i) => point.y >= path.pts[i].y), 'No backtracking or hairpin loop');
  }
});
