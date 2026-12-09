import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {GRAPHICS,initialGraphics,GraphicsGovernor,GraphicsCadence} from '../src/dragon/graphicsQuality.ts';
import {decodeGlb} from './generate-dragon-tiers.mjs';
test('device/GPU information selects full quality on every device without viewport width',()=>{
 assert.equal(initialGraphics({memoryGB:16,cores:16,maxTextureSize:16384,coarse:false}),'high');
 assert.equal(initialGraphics({memoryGB:8,cores:8,maxTextureSize:16384,coarse:true}),'high');
 for(const hint of [{memoryGB:2},{cores:4},{saveData:true},{network:'2g'},{network:'slow-2g'},{software:true},{available:false},{maxTextureSize:4096}]) assert.equal(initialGraphics(hint),'high');
 assert.equal(initialGraphics({}),'high');
 for(const profile of Object.values(GRAPHICS)){assert.equal(profile.maxDpr,Infinity);assert.equal(profile.particles,1);assert.equal(profile.fps,60)}
});
test('cadence retains fractional phase at 30/60/90/120/144 Hz',()=>{
 for(const target of [30,60])for(const hz of [60,90,120,144]){const c=new GraphicsCadence();let draws=0;for(let i=0;i<hz*3;i++)if(c.take(i*1000/hz,target))draws++;assert(Math.abs(draws-target*3)<=1,`${hz}/${target}: ${draws}`);c.reset();assert(c.take(0,target))}
});
test('sustained measured slow rendering never reduces fidelity without changing asset tier',()=>{
 const q=new GraphicsGovernor('high');for(let i=0;i<180;i++)q.observe(40,25,i*40);assert.equal(q.tier,'high');
 for(let i=180;i<230;i++)q.observe(40,25,i*40);assert.equal(q.tier,'high');
 for(let i=230;i<480;i++)q.observe(40,25,i*40);assert.equal(q.tier,'high');assert.equal(q.assetTier,'high');
 for(let i=480;i<1500;i++)q.observe(16.7,1,i*40);assert.equal(q.tier,'high');
});
test('brief hitches, paused documents and transition gaps never cause a tier change',()=>{
 const q=new GraphicsGovernor('high');for(let i=0;i<1200;i++)q.observe(i%100===0?80:16.7,2,i*16.7);assert.equal(q.tier,'high');
 for(let i=0;i<20;i++)q.observe(5000,3,30000+i*5000);assert.equal(q.tier,'high');
});
test('adaptive GLBs preserve every geometry/animation/bone/material byte and the original stays unchanged',async()=>{
 const original=await readFile('public/models/red-chinese-dragon.glb');assert.equal(createHash('sha256').update(original).digest('hex'),'cc6e72439d9a0bc48471de037b89e0a424d6464ce923f5e76f1a34763709547a');
 const source=decodeGlb(original);const imageViews=new Set(source.json.images.map(i=>i.bufferView));
 for(const[tier,max]of[['balanced',2048],['low',1024]]){
  const file=await readFile(`public/models/adaptive/red-dragon-${tier}.glb`),result=decodeGlb(file);assert(file.length<original.length);
  for(const key of ['nodes','meshes','skins','animations','accessors','materials','samplers','textures','extensionsUsed','extensionsRequired']) assert.deepEqual(result.json[key],source.json[key],`${tier}: ${key}`);
  for(let i=0;i<source.json.bufferViews.length;i++){
   const a=source.json.bufferViews[i],b=result.json.bufferViews[i];
   const ea=a.extensions?.EXT_meshopt_compression,eb=b.extensions?.EXT_meshopt_compression;
   if(ea)assert.deepEqual(source.bin.subarray(ea.byteOffset,ea.byteOffset+ea.byteLength),result.bin.subarray(eb.byteOffset,eb.byteOffset+eb.byteLength));
   if(a.buffer===0&&!imageViews.has(i)) assert.deepEqual(source.bin.subarray(a.byteOffset,a.byteOffset+a.byteLength),result.bin.subarray(b.byteOffset,b.byteOffset+b.byteLength));
  }
  for(const image of result.json.images){const v=result.json.bufferViews[image.bufferView],info=await sharp(result.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)).metadata();assert.equal(info.format,'webp');assert(info.width<=max&&info.height<=max)}
 }
});
