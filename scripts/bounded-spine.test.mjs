import assert from 'node:assert/strict';import test from 'node:test';import{Vector3,Quaternion,Matrix4}from'three';import{boundedSpine,turnRadius}from'../src/dragon/boundedSpine.ts';import{fixedLengthSpine,scrollBodyLength}from'../src/dragon/spineLength.ts';
test('neck and tail retain rigid spacing and bounded turns even on a hairpin route',()=>{
 for(const width of[44,144]){const length=scrollBodyLength(width),route=[{x:0,y:0,z:0},{x:300,y:0,z:0},{x:301,y:300,z:0},{x:0,y:301,z:0},{x:0,y:0,z:0}],points=boundedSpine(fixedLengthSpine(route,length),length,width),step=length/(points.length-1);assert.deepEqual(points.at(-1).toArray(),[0,0,0]);let previous;for(let i=1;i<points.length;i++){const direction=points[points.length-1-i].clone().sub(points[points.length-i]);assert.ok(Math.abs(direction.length()-step)<1e-8);direction.normalize();if(previous){const u=1-i/(points.length-1),radius=width*(u>.8?5.5:u<.18?2.75:3.5);assert.ok(direction.angleTo(previous)<=step/radius+1e-7);}previous=direction;}}
});
test('actual scroll joints transport their frames without pinching or abrupt roll between sections',async()=>{
 const{readFile}=await import('node:fs/promises'),{loadGeometry}=await import('./crimson-test-loader.mjs'),{RyuPose,RYU}=await import('../src/dragon/rigPose.ts');globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});const asset=await loadGeometry(await readFile('public/models/red-chinese-dragon.glb')),rig=new RyuPose(asset.scene,asset.animations),width=90,length=scrollBodyLength(width);let previousHead;
 for(let i=0;i<=100;i++){const points=Array.from({length:65},(_,j)=>({x:j/64*length,y:100+Math.sin(j/64*Math.PI*2+i*.02)*width*2,z:0}));rig.update(points,width,1/60,false,false,.75+i*.005);let previous;for(const item of rig.headFirst){const f=rig.scrollFrames.get(item.bone),u=Math.max(0,Math.min(1,(item.z-RYU.tail)/(RYU.neck-RYU.tail)));assert.ok(Math.abs(f.normal.length()-1)<1e-7);assert.ok(Math.abs(f.side.length()-1)<1e-7);assert.ok(Math.abs(f.normal.dot(f.tangent))<1e-7);if(previous){const transport=new Quaternion().setFromUnitVectors(previous.f.tangent,f.tangent),normal=previous.f.normal.clone().applyQuaternion(transport),limit=(previous.u-u)*length/(width*4);assert.ok(normal.angleTo(f.normal)<=limit+1e-7);}previous={f,u};}const head=rig.scrollFrames.get(rig.headFirst[0].bone);const rotation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(head.side,head.normal,head.tangent));if(previousHead)assert.ok(rotation.angleTo(previousHead)<.2);previousHead=rotation;
 }
 assert.ok(rig.curve.points.every(p=>p instanceof Vector3));rig.dispose();
});

test('opposing camera-facing normals rotate smoothly instead of collapsing the head frame',async()=>{
 const{readFile}=await import('node:fs/promises'),{loadGeometry}=await import('./crimson-test-loader.mjs'),{RyuPose}=await import('../src/dragon/rigPose.ts');globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});const asset=await loadGeometry(await readFile('public/models/red-chinese-dragon.glb')),rig=new RyuPose(asset.scene,asset.animations),length=scrollBodyLength(90),points=[{x:0,y:0,z:0},{x:length,y:0,z:0}];let previous;
 const profiles=Array.from({length:101},(_,i)=>.8+i*.004);profiles.push(...profiles.slice().reverse());
 for(const profile of profiles){rig.update(points,90,0,true,false,profile);const f=rig.scrollFrames.get(rig.headFirst[0].bone),m=new Matrix4().makeBasis(f.side,f.normal,f.tangent);assert.ok(Math.abs(m.determinant()-1)<1e-7);const rotation=new Quaternion().setFromRotationMatrix(m);if(previous)assert.ok(previous.angleTo(rotation)<.12);previous=rotation;}
 rig.dispose();
});

test('route sample spacing cannot make the body chase distant points or reverse its bend',()=>{
 const width=90,length=scrollBodyLength(width),head=new Vector3(500,300,0);
 const route=variable=>{const out=[head.clone()];for(let i=1;i<129;i++){const angle=.8*Math.sin(i/128*4),step=length/128*(variable? .3+1.7*(i/128):1);out.push(out.at(-1).clone().add(new Vector3(-Math.cos(angle),Math.sin(angle),0).multiplyScalar(step)));}return out.reverse()};
 const a=boundedSpine(route(false),length,width),b=boundedSpine(route(true),length,width);
 for(let i=0;i<a.length;i++)assert.ok(a[i].distanceTo(b[i])<1e-7,'Local heading must determine the bend, not distance to a moving target');
});

test('a sudden scroll turn eases in while maintaining body length and trailing follow-through',()=>{
 const width=90,length=scrollBodyLength(width),memory=[],count=129;
 const straight=angle=>Array.from({length:count},(_,i)=>new Vector3((i-count+1)*length/(count-1)*Math.cos(angle),(i-count+1)*length/(count-1)*Math.sin(angle),0));
 boundedSpine(straight(0),length,width,memory);
 const blend=1-Math.exp(-8/60),first=boundedSpine(straight(Math.PI/2),length,width,memory,blend);
 const headDirection=first.at(-2).clone().sub(first.at(-1)).normalize(),tailDirection=first[0].clone().sub(first[1]).normalize(),initial=new Vector3(-1,0,0);
 assert.ok(headDirection.angleTo(initial)<=2.4/60+1e-7);assert.ok(tailDirection.angleTo(initial)<headDirection.angleTo(initial));
 for(let i=0;i<90;i++)boundedSpine(straight(Math.PI/2),length,width,memory,blend);
 assert.ok(memory[0].angleTo(new Vector3(0,-1,0))<.001);
 let sum=0;for(let i=1;i<first.length;i++)sum+=first[i].distanceTo(first[i-1]);assert.ok(Math.abs(sum-length)<1e-7);
});

test('a scroll jump across the About profile cannot instantly flip the head',async()=>{
 const{readFile}=await import('node:fs/promises'),{loadGeometry}=await import('./crimson-test-loader.mjs'),{RyuPose}=await import('../src/dragon/rigPose.ts');globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});const asset=await loadGeometry(await readFile('public/models/red-chinese-dragon.glb')),rig=new RyuPose(asset.scene,asset.animations),length=scrollBodyLength(90),points=[{x:0,y:0,z:0},{x:length,y:0,z:0}];
 const rotation=()=>{const f=rig.scrollFrames.get(rig.headFirst[0].bone);return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.side,f.normal,f.tangent))};
 rig.update(points,90,1/60,false,false,.8);const before=rotation();rig.update(points,90,1/60,false,false,1.2);assert.ok(before.angleTo(rotation())<.08);rig.dispose();
});

test('neck-to-tail turning stiffness changes continuously instead of switching abruptly',()=>{
 const width=100;for(const boundary of[.05,.18,.65,.8])assert.ok(Math.abs(turnRadius(boundary-1e-6,width)-turnRadius(boundary+1e-6,width))<.001);
 for(let i=0;i<=100;i++)assert.ok(turnRadius(i/100,width)>=width*2.75&&turnRadius(i/100,width)<=width*5.5);
});
test('one short kink cannot suddenly steer the skull or change the animal length',()=>{
 const width=90,length=scrollBodyLength(width),points=Array.from({length:129},(_,i)=>new Vector3(i*length/128,0,0));
 const straight=boundedSpine(points,length,width);points[127].y=length/128*.5;const changed=boundedSpine(points,length,width);
 const heading=p=>p.at(-2).clone().sub(p.at(-1)).normalize();assert.ok(heading(straight).angleTo(heading(changed))<.06);
 let sum=0;for(let i=1;i<changed.length;i++)sum+=changed[i].distanceTo(changed[i-1]);assert.ok(Math.abs(sum-length)<1e-7);
});
