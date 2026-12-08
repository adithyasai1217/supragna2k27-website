import assert from 'node:assert/strict';import test from 'node:test';import {fixedLengthSpine,scrollBodyLength} from '../src/dragon/spineLength.ts';import{Path}from'../src/dragon/path.ts';
const length=points=>points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z),0);
test('scroll turns retain body length and head position instead of stretching',()=>{
 for(const width of [44,100]){
  const body=scrollBodyLength(width),path=new Path([{x:-500,y:0},{x:100,y:500},{x:700,y:600},{x:100,y:1000},{x:700,y:1500},{x:900,y:2000}]);let min=Infinity,max=0;
  for(let head=0;head<path.length;head+=25){const route=path.glide(head-body,head,width*.24,width*2.5).map(p=>({...p,z:0}));const fixed=fixedLengthSpine(route,body);assert.deepEqual(fixed.at(-1),route.at(-1));const measured=length(fixed);min=Math.min(min,measured);max=Math.max(max,measured);assert.ok(measured/body>.975&&measured/body<1.00001);for(let i=1;i<fixed.length;i++)assert.ok(Math.hypot(fixed[i].x-fixed[i-1].x,fixed[i].y-fixed[i-1].y,fixed[i].z-fixed[i-1].z)<=body/(fixed.length-1)*1.00001);}
  console.log({width,body,min,max});
 }
});
test('a contracted route extends the tail rather than shrinking the whole animal',()=>{const p=fixedLengthSpine([{x:0,y:0,z:0},{x:10,y:0,z:0}],100);assert.equal(p[0].x,-90);assert.equal(p.at(-1).x,10);assert.equal(length(p),100);});
test('tail extension stays finite with duplicate route samples',()=>{const p=fixedLengthSpine([{x:0,y:0,z:0},{x:0,y:0,z:0},{x:10,y:0,z:0}],100);assert.ok(p.every(v=>Object.values(v).every(Number.isFinite)));assert.equal(length(p),100);});

test('the actual scroll rig keeps its length through changing bends and swimming phases',async()=>{
 const {readFile}=await import('node:fs/promises'),{loadGeometry}=await import('./crimson-test-loader.mjs'),{RyuPose}=await import('../src/dragon/rigPose.ts');
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
 const asset=await loadGeometry(await readFile('public/models/red-chinese-dragon.glb')),rig=new RyuPose(asset.scene,asset.animations);
 for(const width of[44,100]){const body=scrollBodyLength(width),path=new Path([{x:-500,y:0},{x:100,y:500},{x:700,y:600},{x:100,y:1000},{x:700,y:1500},{x:900,y:2000}]);
  for(let frame=0;frame<120;frame++){const head=path.length*frame/119,points=path.glide(head-body,head,width*.24,width*2.5).map(p=>({...p,z:0}));rig.update(points,width,1/60,false);const ratio=length(rig.curve.points)/body;assert.ok(ratio>.985&&ratio<=1.0001,`body length ratio ${ratio}`);const end=rig.curve.points.at(-1);assert.ok(Math.hypot(end.x-points.at(-1).x,end.y+points.at(-1).y)<.001);}
 }
 rig.dispose();
});
