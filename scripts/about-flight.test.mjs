import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {aboutBodyWidth,aboutLeadIn,aboutSchoolEntry,aboutCommitteeLane,aboutScrollStops} from '../src/dragon/aboutFlight.ts';
import {Path,ctrlLength} from '../src/dragon/path.ts';
import {RyuPose,RYU} from '../src/dragon/rigPose.ts';
import {loadGeometry} from './crimson-test-loader.mjs';

const gltf=await loadGeometry(await readFile('public/models/crimson-flight.glb'));
const pose=new RyuPose(gltf.scene,gltf.animations),head=gltf.scene.getObjectByName('Head');
for(const viewport of [390,768,1024,1280,1820]){
 const width=aboutBodyWidth(viewport),height=850,length=width*(RYU.neck-RYU.tail)/RYU.width*RYU.lengthScale;
 assert(width>=66&&width<=144,'About must use the full flight silhouette rather than the smaller decorative scale');
 const intro={x:viewport*.46,y:1100},school={x:viewport*.12,y:1800};
 const lead=aboutLeadIn(intro,length,height,width);
 assert(lead.slice(0,2).every(p=>p.x===intro.x+width*4),'The phone entrance must trail outside the school heading');
 const heroLead=aboutLeadIn(intro,length,height,width,true);
 assert(heroLead.every(p=>p.x>intro.x),'The desktop entrance must trail to the right of the copy');
 const entry=aboutSchoolEntry(intro,school,1500,width,viewport);
 assert(entry[0].x>viewport&&entry[1].x>viewport,'The school entry must pass outside the heading on the right');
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
 const lane=aboutCommitteeLane(viewport,width,viewport*.04);
 assert(lane>=0&&lane<viewport*.3,'The committee flight must use its reserved left lane');
 const continuation=new Path([{x:viewport*.15,y:1900},{x:lane,y:2200},{x:lane,y:2600},{x:lane,y:3100},{x:lane,y:3650}]);
 const stops=aboutScrollStops([0,1750,2200,2750,3400],3000);
 assert.equal(stops.at(-1),3000,'The footer waypoint must be reached at the actual bottom of the page');
 assert(stops.every((stop,i)=>!i||stop>stops[i-1]),'Later committee waypoints must keep moving forward');
 const lateHeads=[];
 for(const u of [.55,.75,1]){
  const distance=continuation.length*u,points=continuation.spine(distance-length,distance,width*.2).map(p=>({...p,z:0}));
  pose.update(points,width,0,true);
  lateHeads.push(new THREE.Vector3().setFromMatrixPosition(head.matrixWorld));
 }
 assert(lateHeads[2].distanceTo(lateHeads[0])>height*.6,'The real skull must keep travelling through the committee to the footer');
 assert(Math.abs(lateHeads[2].y+3650)<1,'The final skull pose must reach the footer waypoint');
}
console.log('Full-size About flight, reversible scroll and committee-to-footer travel verified at five viewport widths.');
