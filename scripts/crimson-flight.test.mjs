import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RyuPose,RYU} from '../src/dragon/rigPose.ts';
const b=await readFile('public/models/crimson-flight.glb');const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const meshes=[];let head;gltf.scene.traverse(n=>{if(n.isSkinnedMesh)meshes.push(n);if(n.name==='Head')head=n});
const pose=new RyuPose(gltf.scene,gltf.animations),width=100,length=(RYU.neck-RYU.tail)/RYU.width*RYU.lengthScale*width;
const paths=[[{x:0,y:400,z:0},{x:length,y:400,z:0}],[{x:0,y:650,z:0},{x:800,y:650,z:0},{x:850,y:250,z:0},{x:450,y:250,z:0}]];
let bounds;
for(const path of paths)for(let f=0;f<12;f++){
 pose.update(path,width,7.5/12,false);bounds=new THREE.Box3();
 for(const m of meshes){m.skeleton.update();m.computeBoundingBox();bounds.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld));}
 assert([...bounds.min.toArray(),...bounds.max.toArray()].every(v=>Number.isFinite(v)&&Math.abs(v)<3500));
 const end=path.at(-1),h=new THREE.Vector3().setFromMatrixPosition(head.matrixWorld);assert(h.distanceTo(new THREE.Vector3(end.x,-end.y,end.z))<1,'Neck anchor must stay on the existing path');
 assert(pose.mouth().direction.length()>.99);
}
console.log(JSON.stringify({flightBounds:[bounds.min.toArray(),bounds.max.toArray()],neckAnchored:true,mouthFollowsHead:true}));
