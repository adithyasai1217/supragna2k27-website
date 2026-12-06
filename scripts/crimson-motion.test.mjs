import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {loadGeometry} from './crimson-test-loader.mjs';

const bytes=await readFile('public/models/crimson-flight.glb');
const gltf=await loadGeometry(bytes);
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

// Test visible pupil refocusing independently of skull and blink movement.
for(const side of ['L','R']){
 const root=gltf.scene.getObjectByName('Pupil_'+side);let mesh;root.traverse(n=>{if(n.isSkinnedMesh)mesh=n;});assert(mesh);
 assert(mesh.morphTargetInfluences?.length>=5,'Pupils need directional gaze and dilation targets');
 const points=[],scales=[];
 for(const time of [0,.95,2.1,2.6,3.15,4.45,5.65,6.1,7.5]){
  mixer.setTime(time);gltf.scene.updateMatrixWorld(true);mesh.skeleton.update();
  const eye=gltf.scene.getObjectByName('Eye_'+side);scales.push(eye.scale.y);
  points.push(mesh.getVertexPosition(0,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).applyMatrix4(eye.matrixWorld.clone().invert()));
 }
 assert(Math.max(...points.map(p=>p.distanceTo(points[0])))>.003,'The actual pupil must refocus across the amber lens');
 assert(Math.min(...scales)<.2&&Math.max(...scales)>.99,'Each eye must close and reopen during blinks');
}
console.log('Paired pupil refocusing, dilation and blink closure verified.');

// Keep every tongue vertex behind the lower-jaw tip throughout the jaw cycle.
const tongueRoot=gltf.scene.getObjectByName('Tongue');let tongueMesh;
tongueRoot.traverse(n=>{if(n.isSkinnedMesh)tongueMesh=n;});assert(tongueMesh);
mixer.setTime(0);gltf.scene.updateMatrixWorld(true);
const skull=gltf.scene.getObjectByName('Head'),forward=new THREE.Vector3(1,0,0).transformDirection(skull.matrixWorld.clone().invert());
for(let f=0;f<=60;f++){
 mixer.setTime(f*.125);gltf.scene.updateMatrixWorld(true);tongueMesh.skeleton.update();jawTip.mesh.skeleton.update();
 const inverse=skull.matrixWorld.clone().invert();
 const lip=jawTip.mesh.getVertexPosition(jawTip.index,new THREE.Vector3()).applyMatrix4(jawTip.mesh.matrixWorld).applyMatrix4(inverse).dot(forward);
 for(let i=0;i<tongueMesh.geometry.attributes.position.count;i++){
  const point=tongueMesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(tongueMesh.matrixWorld).applyMatrix4(inverse);
  assert(point.dot(forward)<lip-.015,'Tongue must remain recessed behind the lower lip');
 }
}
console.log('Tongue stays recessed throughout the complete jaw cycle.');
