import assert from 'node:assert/strict';
import { schoolRowPath } from '../src/dragon/schoolRowPath.ts';
import { Path } from '../src/dragon/path.ts';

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
console.log('School-row path regression passed at six desktop widths: no reversed entrance or folded exit.');
