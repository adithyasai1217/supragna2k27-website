import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {loadGeometry} from './crimson-test-loader.mjs';
const bytes=await readFile('public/models/crimson-flight.glb'),j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
assert(j.nodes.some(n=>n.extras?.CrownClosed===true),'The sealed crown must survive export');
assert.equal(j.skins[0].joints.length,60);assert(j.animations.some(a=>a.name==='Crimson_Living_Pose'));assert(j.animations.some(a=>a.name==='Crimson_Mane_Breeze'));assert.equal(j.images?.length,2);
const binStart=20+bytes.readUInt32LE(12)+8;
for(const img of j.images){assert(!img.uri);assert.equal(img.mimeType,'image/png');const v=j.bufferViews[img.bufferView],png=bytes.subarray(binStart+v.byteOffset,binStart+v.byteOffset+v.byteLength);assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);}assert(bytes.length<15*1024*1024);
assert(j.buffers.every(buffer=>!buffer.uri),'The served model must be self-contained');
assert.equal(j.nodes.filter(node=>/^Horn_[LR]$/.test(node.name??'')).length,2,'Exactly two unbranched horns');
assert(j.nodes.some(n=>n.name==='Tongue'),'The tongue must be a separate jaw-bound red surface');
assert.equal(j.nodes.filter(node=>/^Iris_[LR]$/.test(node.name??'')).length,2,'One iris per side');
assert.equal(j.nodes.filter(node=>/^Pupil_[LR]$/.test(node.name??'')).length,2,'One pupil per side');
assert.equal(j.nodes.filter(node=>/^Whisker_[LR]_[0-3]$/.test(node.name??'')).length,8,'Two skull-anchored four-joint whiskers');
const whiskers=['L','R'].map(side=>j.nodes.find(node=>node.name==='Whisker_'+side)?.extras?.WhiskerGuide);
assert(whiskers.every(guide=>guide?.length===15),'Each whisker must retain its fitted muzzle guide');
for(let i=0;i<15;i+=3){
 assert(Math.abs(whiskers[0][i]-whiskers[1][i])<.002,'Whisker lengths must align');
 assert(Math.abs(whiskers[0][i+2]-whiskers[1][i+2])<.002,'Whisker heights must align');
 assert(Math.abs((whiskers[0][i+1]-whiskers[0][1])+(whiskers[1][i+1]-whiskers[1][1]))<.0001,'Whiskers must sweep equally to opposite sides');
}
const gltf=await loadGeometry(bytes);
const meshes=[];gltf.scene.traverse(n=>{if(n.isSkinnedMesh)meshes.push(n)});assert(meshes.length>=5);
gltf.scene.updateMatrixWorld(true);
assert(j.nodes.some(n=>n.name==='CrownMane_Sculpt'),'The crown must retain sculpted crest detail rather than an exposed smooth cap');
const crownNode=gltf.scene.getObjectByName('CrownSeal');assert(crownNode,'The scalp needs its closed crown surface');crownNode.traverse(n=>{if(n.isSkinnedMesh)assert(n.material.color.r>.3&&n.material.color.g<.01,'The crown must remain crimson');});
let strayHornVertices=0;
for(const mesh of meshes){const positions=mesh.geometry.attributes.position;for(let i=0;i<positions.count;i++){
 const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
 if(p.x>-.58&&p.x<-.52&&p.y>.38&&p.y<.41)strayHornVertices++;
}}
assert.equal(strayHornVertices,0,'The curved centre appendage must not remain behind the two horns');

for(const side of ['L','R']){
 const eye=gltf.scene.getObjectByName('Iris_'+side);assert(eye);
 let irisColours;eye.traverse(n=>{if(n.isMesh)irisColours=n.geometry.attributes.color;});assert(irisColours,'Natural iris shading must survive finish export');let amber=0;for(let i=0;i<irisColours.count;i++)if(irisColours.getX(i)>irisColours.getY(i)*1.5)amber++;assert(amber>irisColours.count*.5,'The iris must stay amber rather than white');
 const size=new THREE.Box3().setFromObject(eye,true).getSize(new THREE.Vector3());
 assert(size.x>.035&&size.y>.014,'The substantially larger eye opening must survive export');
}
let crestSamples=0,goldSamples=0;
for(const m of meshes){
 const colours=m.geometry.attributes.color,solid=m.material.color;if(!colours&&!solid)continue;
 for(let i=0;i<m.geometry.attributes.position.count;i++){
  const p=m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld);
  if(p.x>-.12&&p.x<.08&&p.y>.17&&p.y<.25&&Math.abs(p.z)<.06){
   crestSamples++;if((colours?colours.getY(i)*solid.g:solid.g)>(colours?colours.getX(i)*solid.r:solid.r)*.25)goldSamples++;
  }
 }
}
assert(crestSamples>100&&goldSamples/crestSamples>.90,'Dorsal spike tips must be goldish rather than crimson');
const teeth=j.materials.find(m=>m.name==='White_Teeth')?.pbrMetallicRoughness;assert(teeth&&teeth.metallicFactor===0&&Math.abs(teeth.baseColorFactor[0]-teeth.baseColorFactor[1])<.001&&Math.abs(teeth.baseColorFactor[1]-teeth.baseColorFactor[2])<.001&&teeth.baseColorFactor[0]>.9,'Teeth must share one white, non-metallic material');
const tongue=j.materials.find(m=>m.name==='Tongue_Red')?.pbrMetallicRoughness?.baseColorFactor;assert(tongue&&tongue[0]>.4&&tongue[0]>tongue[1]*10,'The tongue must be visibly red');
const tongueNode=gltf.scene.getObjectByName('Tongue');let tongueMesh;tongueNode.traverse(n=>{if(n.isSkinnedMesh)tongueMesh=n;});assert(tongueMesh&&tongueMesh.material.color.r>.4&&tongueMesh.material.color.g<.01&&tongueMesh.material.roughness>.6,'Tongue must remain red with restrained white specular highlights');
const white=j.materials.find(material=>material.name?.startsWith('Ivory_Flowing_Mane'))?.pbrMetallicRoughness?.baseColorFactor;
assert(white&&white[0]>white[1]&&white[1]>white[2]&&white[1]/white[0]>.6&&white[2]/white[0]>.3,'The mane must retain its previous warm ivory colour');
for(const m of meshes)if(/^(Crimson_Sculpted_Scales|Ivory_Flowing_Mane|Warm_Gold_Detail)/.test(m.material.name)){const c=m.geometry.attributes.color;let crown=false;for(let n=m;n;n=n.parent)if(n.name==='CrownSeal')crown=true;if(crown&&!c){assert(m.material.color.r>.3&&m.material.color.g<.01,'The constant-colour crown must stay crimson');continue;}assert(c,'Sculpt relief must survive export');for(let i=0;i<c.count;i+=37)assert(Math.abs(c.getX(i)-c.getY(i))<.005&&Math.abs(c.getX(i)-c.getZ(i))<.005,'Relief must be neutral so anatomical palettes do not bleed')};
const track=[];let vertices=0;
for(const m of meshes){
 const p=m.geometry.attributes.position,w=m.geometry.attributes.skinWeight,id=m.geometry.index;vertices+=p.count;
 for(let i=0;i<p.count;i++){let sum=0;for(let k=0;k<4;k++)sum+=w.getComponent(i,k);assert(Math.abs(sum-1)<.006);}
 const triangles=[];for(let i=0;i<id.count;i+=3*23)triangles.push([id.getX(i),id.getX(i+1),id.getX(i+2)]);
 const ids=[...new Set(triangles.flat())],rest=new Map();for(const i of ids)rest.set(i,m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld));track.push({m,triangles,ids,rest});
}
const mix=new THREE.AnimationMixer(gltf.scene);gltf.animations.forEach(c=>mix.clipAction(c).play());let maxStretch=0;let changed=0;
for(let f=0;f<12;f++){
 mix.setTime(f*7.5/12);gltf.scene.updateMatrixWorld(true);
 for(const {m,triangles,ids,rest} of track){m.skeleton.update();const out=new Map();for(const i of ids){const p=m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld);assert(p.toArray().every(v=>Number.isFinite(v)&&Math.abs(v)<3));out.set(i,p);changed=Math.max(changed,p.distanceTo(rest.get(i)));}
  for(const tri of triangles)for(let k=0;k<3;k++){const a=tri[k],b=tri[(k+1)%3],d=rest.get(a).distanceTo(rest.get(b));// Sub-millimetre native edges are checked by absolute growth; ratios
   // amplify quantized weight rounding after UV/material vertex splitting.
   if(d<=.001)assert(out.get(a).distanceTo(out.get(b))-d<.001,'Tiny surface edges separate visibly');if(d>.001){const ratio=out.get(a).distanceTo(out.get(b))/d;maxStretch=Math.max(maxStretch,ratio);}}
 }
}
console.log(JSON.stringify({bytes:bytes.length,bones:j.skins[0].joints.length,vertices,sampledMaxStretch:maxStretch,motionDistance:changed}));
assert(changed>.01);assert(maxStretch<2,'Surface seam stretches excessively');
