import assert from 'node:assert/strict';
import { schoolRowPath } from '../src/dragon/schoolRowPath.ts';
import { Path, followScroll } from '../src/dragon/path.ts';
import { schoolFlightLane } from '../src/dragon/schoolFlightLane.ts';

for (const width of [800, 1024, 1280, 1440, 1850, 1920]) {
  const height = 900;
  const anchors = [-10,90,110,70,-30].map((offset,i)=>({x:width*(0.12+i*0.19),y:1500+offset}));
  const { points, anchorIndices } = schoolRowPath(anchors,width,height);
  assert.deepEqual(anchorIndices.map(i=>points[i]),anchors);
  assert(points[0].x<0, 'The tail must enter from the left, not double back from Law.');
  assert(points.at(-1).x>width, 'The exit bend must remain outside the visible row.');
  const path = new Path(points,48);
  let previous = -Infinity;
  for (let distance=0;distance<=path.length;distance+=2) {
    const p=path.at(distance);
    assert(Number.isFinite(p.x)&&Number.isFinite(p.y));
    assert(p.x>=previous-0.001, `Path reverses at width ${width}`);
    previous=p.x;
  }
}

for (const width of [390, 768, 1024, 1440, 2062, 2560]) {
  const bodyWidth = Math.max(68, Math.min(144, width * .105));
  const anchors = Array.from({ length: 6 }, (_, i) =>
    schoolFlightLane({ x: i % 2 ? width * .91 : width * .09, y: 900 + i * 300 }, width));
  const path = new Path(anchors);
  for (let head = 0; head < path.length; head += bodyWidth * .2) {
    const spine = path.glide(head - bodyWidth * 16, head, bodyWidth * .24, bodyWidth * 2.5);
    for (let i = 1; i < spine.length; i++) {
      const dx = spine[i].x - spine[i-1].x;
      const dy = spine[i].y - spine[i-1].y;
      assert(dy > 0, `The dragon doubles back at viewport width ${width}`);
      assert(Math.abs(dx / dy) < 2, `The school turn is too sharp at viewport width ${width}`);
    }
  }
}
for (const width of [68, 100, 144]) {
  const step = 1 / 60;
  assert.equal(followScroll(NaN, 625, step, width), 625);
  for (const [previous, target] of [[300, 3200], [3200, 300]]) {
    const next = followScroll(previous, target, step, width);
    assert(Math.abs(next - target) <= width * .45 + 1e-9);
    assert(Math.abs(followScroll(next, target, step, width) - target) < Math.abs(next - target));
  }
  assert(followScroll(600, 613, step, width) > 600 && followScroll(600, 613, step, width) < 613);
}
console.log('School-row path regression passed at six desktop widths: no reversed entrance or folded exit.');
