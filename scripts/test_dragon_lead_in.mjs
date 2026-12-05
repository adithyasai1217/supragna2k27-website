import assert from 'node:assert/strict';
import { dragonLeadIn, heroDeparture } from '../src/dragon/leadIn.ts';
import { Path, ctrlLength } from '../src/dragon/path.ts';

const cross = (a, b, c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
for (const [width, height] of [[320,640],[360,740],[393,830],[430,932],[760,900],[844,390],[1024,768],[1440,900],[1920,1080]]) {
  const W = Math.max(68, Math.min(144, width*0.105));
  const anchor = {x:width*(width<=760?0.88:0.84),y:width<=760?64+230+width*.5:Math.max(800,height)*.41};
  const controls = dragonLeadIn(width,height,W,anchor);
  assert(controls[4].x-anchor.x >= W*3.2-0.001, 'The return turn must leave room for the body and fins.');
  assert(controls[3].y-controls[4].y >= W*3-0.001, 'The vertical turn must not collapse on short viewports.');
  const path = new Path([...controls,anchor],24);
  for (let i=1;i<path.pts.length;i++) {
    const a=path.pts[i-1],b=path.pts[i];
    assert(Number.isFinite(a.x)&&Number.isFinite(a.y));
    for (let j=i+2;j<path.pts.length;j++) {
      const c=path.pts[j-1],d=path.pts[j];
      assert(!(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0), `The entrance crosses itself at ${width}px.`);
    }
  }

  // The failure happened AFTER the first waypoint: the face descended through the returning body.
  // Check the whole skull/snout sweep against the trailing body, not just the initial centreline.
  const next = {x:Math.max(24,width*0.04),y:height*(width<=760?1.9:2.1)};
  const departure = new Path([...controls,anchor,...heroDeparture(height,W,anchor,next),next],24);
  const begin = ctrlLength(departure,controls.length,24);
  let clearance = Infinity;
  for (let s=begin;s<=departure.length;s+=W*0.4) {
    const p=departure.at(s),q=departure.at(s-W*2.2);
    const dx=p.x-q.x,dy=p.y-q.y,len=Math.hypot(dx,dy)||1;
    for (let along=0;along<=W*3.1;along+=W*0.5) {
      const head={x:p.x+dx/len*along,y:p.y+dy/len*along};
      for (let d=s-W*(1.589386/0.12*1.2);d<s-W*5;d+=W*0.4) {
        const body=departure.at(d);
        clearance=Math.min(clearance,Math.hypot(head.x-body.x,head.y-body.y));
      }
    }
  }
  assert(clearance>W*3, `Face/body clearance at ${width}px is only ${(clearance/W).toFixed(2)} body widths.`);
}
console.log('Dragon path passed at nine sizes: spacious entrance and head/body clearance throughout the hero departure.');
