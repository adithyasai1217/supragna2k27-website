import test from 'node:test';import assert from 'node:assert/strict';import sharp from 'sharp';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
test('phone crossing preserves original model provenance, full-tail exit and animated frames',async()=>{
 const hash=createHash('sha256').update(await readFile('public/models/red-chinese-dragon.glb')).digest('hex');
 for(const name of ['portrait','landscape']) {
  const m=JSON.parse(await readFile(`public/images/transition/${name}.json`,'utf8')),file=`public/images/transition/${name}.webp`,info=await sharp(file).metadata();
  assert.equal(m.sourceSha256,hash);assert.equal(m.frames.length,91);assert.equal(info.width,m.frameWidth*m.columns);
  const alphas=[];
  for(const i of [0,30,45,60,90]) {
   const data=await sharp(file).extract({left:i%m.columns*m.frameWidth,top:Math.floor(i/m.columns)*m.frameHeight,width:m.frameWidth,height:m.frameHeight}).ensureAlpha().raw().toBuffer();
   let alpha=0;for(let a=3;a<data.length;a+=4)alpha+=data[a];alphas.push(alpha);
  }
  assert.equal(alphas[0],0,'head starts outside');assert.equal(alphas.at(-1),0,'whole tail exits');assert.ok(alphas[2]>10000);assert.notEqual(alphas[1],alphas[3]);
  const fire=await sharp(`public/images/transition/${name}-fire.webp`).metadata();
  assert.equal(fire.width,m.fire.width*m.fire.columns);
  assert.ok(fire.height>=Math.ceil((m.fire.closing+m.fire.waiting+m.fire.opening)/m.fire.columns)*m.fire.height);
  assert.ok(m.frames.at(-1).wipe>1);assert.ok((await readFile(file)).length<600000);
 }
});
