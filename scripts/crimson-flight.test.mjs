import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {loadGeometry} from './crimson-test-loader.mjs';
import {RyuPose,RYU} from '../src/dragon/rigPose.ts';
const b=await readFile('public/models/crimson-flight.glb');const gltf=await loadGeometry(b);
const meshes=[];let head;gltf.scene.traverse(n=>{if(n.isSkinnedMesh)meshes.push(n);if(n.name==='Head')head=n});
gltf.scene.updateMatrixWorld(true);let tailTip;
for(const mesh of meshes)if(mesh.material.name.startsWith('Ivory_Flowing_Mane'))for(let i=0;i<mesh.geometry.attributes.position.count;i++){const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);if(p.x>.5&&p.y>.1&&(!tailTip||p.y>tailTip.height))tailTip={mesh,index:i,height:p.y};}
assert(tailTip,'The source tail plume must exist');
const headUpLocal=new THREE.Vector3(0,1,0).transformDirection(head.matrixWorld.clone().invert());
const pose=new RyuPose(gltf.scene,gltf.animations),width=100,length=(RYU.neck-RYU.tail)/RYU.width*RYU.lengthScale*width;
const paths=[[{x:0,y:400,z:0},{x:length,y:400,z:0}],[{x:0,y:650,z:0},{x:800,y:650,z:0},{x:850,y:250,z:0},{x:450,y:250,z:0}]];
let bounds;
for(const path of paths)for(let f=0;f<12;f++){
 pose.update(path,width,7.5/12,false);bounds=new THREE.Box3();
 for(const m of meshes){m.skeleton.update();m.computeBoundingBox();bounds.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld));}
 assert([...bounds.min.toArray(),...bounds.max.toArray()].every(v=>Number.isFinite(v)&&Math.abs(v)<3500));
 const end=path.at(-1),h=new THREE.Vector3().setFromMatrixPosition(head.matrixWorld);assert(h.distanceTo(new THREE.Vector3(end.x,-end.y,end.z))<1,'Neck anchor must stay on the existing path');
 const skullScale=new THREE.Vector3().setFromMatrixScale(head.matrixWorld);
 assert(Math.abs(skullScale.x/(width/.14)-RYU.crimsonSize)<.025,'The smaller skull must follow the same proportional display scale');
 assert(pose.mouth().direction.length()>.99);
}
console.log(JSON.stringify({flightBounds:[bounds.min.toArray(),bounds.max.toArray()],neckAnchored:true,mouthFollowsHead:true}));
// Resizing must be a proportional contraction of the whole curved silhouette.
// Trimming its tail parameter instead pulled the plume towards the face.
const displaySize=RYU.crimsonSize,path=paths[1],end=path.at(-1),anchor=new THREE.Vector3(end.x,-end.y,end.z);
const sample=()=>meshes.flatMap(m=>{
 m.skeleton.update();const count=m.geometry.attributes.position.count;
 return [0,Math.floor(count/2),count-1].map(i=>m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld));
});
try{
 RYU.crimsonSize=1;pose.update(path,width,0,true);const full=sample();
 RYU.crimsonSize=displaySize;pose.update(path,width,0,true);const smaller=sample();
 full.forEach((point,i)=>assert(point.sub(anchor).multiplyScalar(displaySize).add(anchor).distanceTo(smaller[i])<.1,'Resize must preserve the head/body/tail proportions along curved routes'));
}finally{RYU.crimsonSize=displaySize;}
pose.update(paths[0],width,0,true);const stable=head.matrixWorld.clone();
for(const [points,w] of [[[],width],[[{x:0,y:0,z:0}],width],[[{x:1,y:1,z:0},{x:1,y:1,z:0}],width],[[{x:0,y:0,z:0},{x:NaN,y:1,z:0}],width],[paths[0],0],[paths[0],Infinity]]){
 pose.update(points,w,0,true);
 assert(head.matrixWorld.equals(stable),'Incomplete, non-finite or collapsed paths must not corrupt the last valid pose');
}
pose.update([{x:0,y:0,z:0},{x:900,y:100,z:0}],width,0,true);
assert(new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).distanceTo(new THREE.Vector3(900,-100,0))<1,'The next valid path must recover normally');

// A slow scroll across vertical headings must not trigger a roll flip.
let previousHeading;
for(let i=0;i<=40;i++){
 const angle=Math.PI/2-.4+i*.02,end={x:1100,y:900,z:0};
 pose.update([{x:end.x-Math.cos(angle)*length,y:end.y+Math.sin(angle)*length,z:0},end],width,0,true);
 const heading=new THREE.Quaternion();head.matrixWorld.decompose(new THREE.Vector3(),heading,new THREE.Vector3());
 if(previousHeading)assert(heading.angleTo(previousHeading)<.04,'Near-vertical scroll turns must not corkscrew the head');
 previousHeading=heading;
}

// Both outbound and returning headings keep the brow/horns above the jaw.
// A smooth screen-plane rotation alone still passes continuity while inverted.
for(let i=0;i<=72;i++){
 const angle=i*Math.PI/36,end={x:1100,y:900,z:0};
 pose.update([{x:end.x-Math.cos(angle)*length,y:end.y+Math.sin(angle)*length,z:0},end],width,0,true);
 const up=headUpLocal.clone().transformDirection(head.matrixWorld);
 assert(up.y>-.04,'The skull must not turn upside down at a scroll return');
 if(Math.abs(Math.cos(angle))>.9)assert(up.y>.5,'Horizontal flight must keep the brow above the jaw in either direction');
}

// A static transition route must still have a visibly swimming tail; translating
// a rigid model across the screen is not articulation.
const tail=gltf.scene.getObjectByName('Tail_Plume_0'),tailPositions=[],headRotations=[],plumeTips=[];
const crossing=[{x:0,y:400,z:0},{x:length,y:400,z:0}];
for(let frame=0;frame<12;frame++){
 pose.update(crossing,width,.1,false,true);
 tailPositions.push(new THREE.Vector3().setFromMatrixPosition(tail.matrixWorld));
 tailTip.mesh.skeleton.update();plumeTips.push(tailTip.mesh.getVertexPosition(tailTip.index,new THREE.Vector3()).applyMatrix4(tailTip.mesh.matrixWorld).applyMatrix4(tail.matrixWorld.clone().invert()));
 const q=new THREE.Quaternion();head.matrixWorld.decompose(new THREE.Vector3(),q,new THREE.Vector3());headRotations.push(q);
}
assert(Math.max(...tailPositions.map(p=>p.distanceTo(tailPositions[0])))>width*.65,'The transition tail must visibly swim during the short crossing, relative to the stationary head');
assert(Math.max(...headRotations.map(q=>q.angleTo(headRotations[0])))<.18,'Tail articulation must not spin the whole skull');

assert(Math.max(...plumeTips.map(p=>p.distanceTo(plumeTips[0])))>.005,'The actual plume surface must flex relative to its tail root');
