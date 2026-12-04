import assert from 'node:assert/strict';
import { dragonLeadIn } from '../src/dragon/leadIn.ts';
import { Path } from '../src/dragon/path.ts';

const cross = (a, b, c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
for (const [width, height] of [[320,640],[393,830],[430,932],[760,900],[1024,768],[1440,900],[1920,1080]]) {
  const W = Math.max(46, Math.min(92, width*0.068));
  const anchor = {x:width*(width<=760?0.82:0.77),y:height*(width<=760?0.24:0.48)};
  const controls = dragonLeadIn(width,height,W,anchor);
  assert(controls[4].x-anchor.x >= W*3.2-0.001, 'The return turn must leave room for the body and fins.');
  assert(controls[3].y-controls[4].y >= W*4-0.001, 'The vertical turn must not collapse on short viewports.');
  const path = new Path([...controls,anchor],24);
  for (let i=1;i<path.pts.length;i++) {
    const a=path.pts[i-1],b=path.pts[i];
    assert(Number.isFinite(a.x)&&Number.isFinite(a.y));
    for (let j=i+2;j<path.pts.length;j++) {
      const c=path.pts[j-1],d=path.pts[j];
      assert(!(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0), `The entrance crosses itself at ${width}px.`);
    }
  }
}
console.log('Dragon entrance passed at seven mobile and desktop sizes: spacious turns and no crossing segments.');
