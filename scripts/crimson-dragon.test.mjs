import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const bytes=await readFile('public/models/crimson-flight.glb'),j=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
assert.equal(j.skins[0].joints.length,60);assert(j.animations.some(a=>a.name==='Crimson_Living_Pose'));assert(j.animations.some(a=>a.name==='Crimson_Mane_Breeze'));assert(!(j.images?.length));assert(bytes.length<15*1024*1024);
assert(j.buffers.every(buffer=>!buffer.uri),'The served model must be self-contained');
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
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const meshes=[];gltf.scene.traverse(n=>{if(n.isSkinnedMesh)meshes.push(n)});assert(meshes.length>=5);
gltf.scene.updateMatrixWorld(true);
for(const side of ['L','R']){
 const eye=gltf.scene.getObjectByName('Iris_'+side);assert(eye);
 const size=new THREE.Box3().setFromObject(eye,true).getSize(new THREE.Vector3());
 assert(size.x>.035&&size.y>.014,'The substantially larger eye opening must survive export');
}
let crestSamples=0,goldSamples=0;
for(const m of meshes){
 const colours=m.geometry.attributes.color,solid=m.material.color;if(!colours&&!solid)continue;
 for(let i=0;i<m.geometry.attributes.position.count;i++){
  const p=m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld);
  if(p.x>-.12&&p.x<.08&&p.y>.17&&p.y<.25&&Math.abs(p.z)<.06){
   crestSamples++;if((colours?colours.getY(i):solid.g)>(colours?colours.getX(i):solid.r)*.25)goldSamples++;
  }
 }
}
assert(crestSamples>100&&goldSamples/crestSamples>.90,'Dorsal spike tips must be goldish rather than crimson');
const white=j.materials.find(material=>material.name?.startsWith('Ivory_Flowing_Mane'))?.pbrMetallicRoughness?.baseColorFactor;
assert(white&&white[0]>white[1]&&white[1]>white[2]&&white[1]/white[0]>.6&&white[2]/white[0]>.3,'The mane must retain its previous warm ivory colour');
for(const m of meshes)if(/^(Crimson_Sculpted_Scales|Ivory_Flowing_Mane|Warm_Gold_Detail)/.test(m.material.name))assert(!m.material.vertexColors,'Anatomical colours must not mix through vertex-colour interpolation');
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
  for(const tri of triangles)for(let k=0;k<3;k++){const a=tri[k],b=tri[(k+1)%3],d=rest.get(a).distanceTo(rest.get(b));if(d>.0005){const ratio=out.get(a).distanceTo(out.get(b))/d;maxStretch=Math.max(maxStretch,ratio);}}
 }
}
console.log(JSON.stringify({bytes:bytes.length,bones:j.skins[0].joints.length,vertices,sampledMaxStretch:maxStretch,motionDistance:changed}));
assert(changed>.01);assert(maxStretch<2,'Surface seam stretches excessively');
