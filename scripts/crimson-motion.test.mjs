import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const bytes=await readFile('public/models/crimson-flight.glb');
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const mixer=new THREE.AnimationMixer(gltf.scene);gltf.animations.forEach(clip=>mixer.clipAction(clip).play());
const names=['Fore_L_1','Fore_R_1','Hind_L_1','Hind_R_1','Jaw'];
const bones=names.map(name=>gltf.scene.getObjectByName(name));assert(bones.every(Boolean));
const samples=new Map(names.map(name=>[name,[]]));
const targets=[];
let jawTip;
gltf.scene.traverse(mesh=>{
 if(!mesh.isSkinnedMesh)return;
 const weights=mesh.geometry.attributes.skinWeight,indices=mesh.geometry.attributes.skinIndex;
 if(mesh.material.name.startsWith('Crimson_Sculpted_Scales'))for(let i=0;i<weights.count;i++){
  const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
  if(p.x>-.36&&p.x<-.24&&p.y>.07&&p.y<.155&&Math.abs(p.z)<.1&&(!jawTip||p.x>jawTip.x))jawTip={mesh,name:'JawTip',index:i,points:[],x:p.x};
 }
 for(const name of ['Fore_L_2','Fore_R_2','Hind_L_2','Hind_R_2','Jaw']){
  const boneIndex=mesh.skeleton.bones.findIndex(bone=>bone.name===name);
  let furthest=-1,chosen=-1;const pivot=mesh.skeleton.bones[boneIndex]?.getWorldPosition(new THREE.Vector3());if(!pivot)continue;
  for(let i=0;i<weights.count;i++)for(let k=0;k<4;k++)if(indices.getComponent(i,k)===boneIndex&&weights.getComponent(i,k)>.95){
   const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld),d=p.distanceToSquared(pivot);if(d>furthest){furthest=d;chosen=i;}
  }
  if(chosen>=0)targets.push({mesh,name,index:chosen,points:[]});
 }
});
assert(jawTip,'The anterior lower jaw must be present');targets.push(jawTip);
for(let f=0;f<30;f++){
 mixer.setTime(f*.25);gltf.scene.updateMatrixWorld(true);
 names.forEach((name,i)=>samples.get(name).push(bones[i].quaternion.clone()));
 for(const target of targets){
  target.mesh.skeleton.update();const parent=gltf.scene.getObjectByName(target.name.startsWith('Jaw')?'Head':target.name.replace(/_2$/,'_0'));
  const p=target.mesh.getVertexPosition(target.index,new THREE.Vector3()).applyMatrix4(target.mesh.matrixWorld).applyMatrix4(parent.matrixWorld.clone().invert());target.points.push(p);
 }
}
for(const name of names){
 const poses=samples.get(name),range=Math.max(...poses.map(q=>q.angleTo(poses[0])));
 assert(range>(name==='Jaw'?.25:.4),`${name} needs visible articulation independent of the flight path`);
}
for(const name of ['Fore_L_2','Fore_R_2','Hind_L_2','Hind_R_2','Jaw','JawTip']){
 const movement=Math.max(...targets.filter(target=>target.name===name).map(target=>Math.max(...target.points.map(point=>point.distanceTo(target.points[0])))));
 assert(movement>(name.startsWith('Jaw')?.02:.025),`${name} must move the actual skinned surface, not just an unused bone`);
}
assert(samples.get('Jaw')[8].angleTo(samples.get('Jaw')[0])>.25,'The jaw must open during the 1.8-3 second fire window');
assert(samples.get('Jaw')[20].angleTo(samples.get('Jaw')[0])<.08,'The jaw must settle after breathing fire');
console.log('Visible elbow, wrist/paw and jaw movement verified across the complete cycle.');
