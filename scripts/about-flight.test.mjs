import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {aboutBodyWidth,aboutLeadIn,aboutSchoolEntry} from '../src/dragon/aboutFlight.ts';
import {Path,ctrlLength} from '../src/dragon/path.ts';
import {RyuPose,RYU} from '../src/dragon/rigPose.ts';
import {loadGeometry} from './crimson-test-loader.mjs';

const gltf=await loadGeometry(await readFile('public/models/crimson-flight.glb'));
const pose=new RyuPose(gltf.scene,gltf.animations),head=gltf.scene.getObjectByName('Head');
for(const viewport of [390,768,1024,1280,1820]){
 const width=aboutBodyWidth(viewport),height=850,length=width*(RYU.neck-RYU.tail)/RYU.width*RYU.lengthScale;
 const intro={x:viewport*.46,y:1100},school={x:viewport*.12,y:1800};
 const lead=aboutLeadIn(intro,length,height,width);
 assert(lead.every(p=>Math.abs(p.x-intro.x)<=width*.25+1e-6),'The introduction must use the copy gutter, not the hero sweep');
 const entry=aboutSchoolEntry(intro,school,1500,width);
 assert(entry[1].x<0&&entry[2].x<0,'The school entry must pass outside the heading');
 assert(entry[2].y>=entry[1].y,'The entry must not double back vertically');
 const path=new Path([...lead,intro,...entry,school,{x:viewport*.35,y:1900},{x:viewport*.6,y:1920},{x:viewport*.88,y:1780},{x:viewport+300,y:1900}]);
 const start=ctrlLength(path,3),end=path.length-width*2;
 const sample=s=>{
  const points=path.spine(s-length,s,width*.2).map(p=>({...p,z:0}));
  pose.update(points,width,0,true);
  const position=new THREE.Vector3().setFromMatrixPosition(head.matrixWorld),target=points.at(-1);
  assert(position.distanceTo(new THREE.Vector3(target.x,-target.y,0))<1,'The real skull must follow scroll progress');
  assert(position.toArray().every(Number.isFinite));return position;
 };
 const first=sample(start);let furthest=0;
 for(let step=1;step<=12;step++)furthest=Math.max(furthest,sample(start+(end-start)*step/12).distanceTo(first));
 assert(furthest>width*5,'Scrolling must visibly move the dragon, not leave it in a portrait pose');
 assert(sample(start).distanceTo(first)<1,'Reverse scrolling must return to the earlier pose');
}
console.log('About scroll travel, gutter entry and reversible skull motion verified at five viewport widths.');
