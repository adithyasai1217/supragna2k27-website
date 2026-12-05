import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RyuPose, RYU } from '../src/dragon/rigPose.ts';

function parse(bytes) {
  const length = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + length)), bin: bytes.subarray(28 + length) };
}
const original = parse(await readFile('public/models/ryu-original.glb'));
const bytes = await readFile('public/models/ryu-rigged.glb');
const asset = parse(bytes);
const textureHashes = ({ json, bin }) => json.images.map(image => {
  const view = json.bufferViews[image.bufferView];
  return createHash('sha256').update(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
}).sort();

test('repaired derivative preserves original textures and the detailed surface', () => {
  assert.deepEqual(textureHashes(asset), textureHashes(original));
  assert.equal(asset.json.skins[0].joints.length, 115);
  const surfaceTriangles = asset.json.accessors[asset.json.meshes[0].primitives[0].indices].count / 3;
  assert(surfaceTriangles > 459000 && surfaceTriangles < 461000, 'Preserve the detailed source body after replacing the tail plume and malformed lower mouth');
  const names=asset.json.nodes.map(node=>node.name??'');
  assert.equal(names.filter(name=>/^Whisker_[LR]_[0-4]$/.test(name)).length,10);
  assert.equal(names.filter(name=>/^TailLock_\d{2}_[0-3]$/.test(name)).length,48);
  assert.equal(names.filter(name=>/^Mane_[LR]_[0-2]$/.test(name)).length,6);
  assert(asset.json.animations.some(clip => clip.name === 'Ryu_Living_Flight'));
  assert.deepEqual(asset.json.nodes.filter(node => /^Eye_[LR]$/.test(node.name ?? '')).map(node => node.name).sort(), ['Eye_L', 'Eye_R']);
  assert.equal(asset.json.materials.filter(material => material.name === 'Ryu_Amber_Eye').length, 1);
  assert.equal(asset.json.materials.filter(material => material.name === 'Ryu_Slit_Pupil').length, 1);
  assert.equal(asset.json.materials[0].pbrMetallicRoughness.baseColorTexture.texCoord, 1, 'The duplicated markings must use the corrected colour UV');
  assert.equal(asset.json.materials[0].normalTexture.texCoord ?? 0, 0, 'Keep original facial normal detail');
  assert(bytes.length < 25 * 1024 * 1024);
});

// Decode real skin data in Node, omitting only the image decoding needed by WebGL.
const json = structuredClone(asset.json);
for (const material of json.materials) {
  delete material.normalTexture;
  delete material.pbrMetallicRoughness.baseColorTexture;
  delete material.pbrMetallicRoughness.metallicRoughnessTexture;
}
json.images = []; json.textures = [];
let text = Buffer.from(JSON.stringify(json));
text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const oldLength = bytes.readUInt32LE(12), header = Buffer.from(bytes.subarray(0, 20));
header.writeUInt32LE(text.length, 12);
header.writeUInt32LE(bytes.length - oldLength + text.length, 8);
const data = Buffer.concat([header, text, bytes.subarray(20 + oldLength)]);
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
let mesh;
gltf.scene.traverse(node => { if (node.isSkinnedMesh && (!mesh || node.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = node; });
assert(mesh);
const restFrames = mesh.skeleton.bones.filter(bone => bone.name.startsWith('Spine_')).map(bone => {
  const inverse = bone.matrixWorld.clone().invert();
  return { bone, up: new THREE.Vector3(0, 1, 0).transformDirection(inverse), forward: new THREE.Vector3(0, 0, 1).transformDirection(inverse) };
});
const restPositions = new Float64Array(mesh.geometry.attributes.position.count * 3);
const footTriangles = [];
const footVertices = new Set();
const tailTriangles = [];
const tailVertices = new Set();
const restVector = new THREE.Vector3();
for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
  restVector.fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld);
  restVector.toArray(restPositions, i * 3);
}

test('distal feet have solid claw weights and no triangles joining opposite legs', () => {
  const { skinIndex, skinWeight } = mesh.geometry.attributes;
  for (let i = 0; i < skinIndex.count; i++) {
    if (restPositions[i * 3 + 1] >= -0.208) continue;
    let clawWeight = 0;
    for (let k = 0; k < 4; k++) {
      const weight = skinWeight.getComponent(i, k);
      if (weight > 0.001) {
        assert(mesh.skeleton.bones[skinIndex.getComponent(i, k)].name.endsWith('_Claw'), `Foot vertex ${i} must not follow the spine or an opposite limb`);
        clawWeight += weight;
      }
    }
    assert(clawWeight > 0.99);
  }
  const index = mesh.geometry.index;
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (ids.every(id => restPositions[id * 3 + 1] < -0.13)) {
      const xs = ids.map(id => restPositions[id * 3]);
      assert(!(Math.min(...xs) < -0.0005 && Math.max(...xs) > 0.0005), 'A lower-foot face still spans both sides of the body');
      const sides = new Set();
      for (const id of ids) for (let k = 0; k < 4; k++) {
        if (skinWeight.getComponent(id, k) < 0.01) continue;
        const name = mesh.skeleton.bones[skinIndex.getComponent(id, k)].name;
        const match = /^(Fore|Hind)_([LR])_/.exec(name);
        if (match) sides.add(match[2]);
      }
      assert(sides.size < 2, 'A foot triangle would stretch between independently animated left/right joints');
    }
    if (ids.every(id => restPositions[id * 3 + 1] < -0.208)) {
      footTriangles.push(ids); ids.forEach(id => footVertices.add(id));
    }
    if (ids.every(id => restPositions[id * 3 + 2] < -0.4)) {
      tailTriangles.push(ids); ids.forEach(id => tailVertices.add(id));
    }
  }
  assert(footTriangles.length > 1000, 'Inspect the actual detailed foot surface');
});

test('the rebuilt mandible and tooth triangles remain rigid on their own joints', () => {
  const sides=new Set();let mandible=0,teeth=0;
  gltf.scene.traverse(node=>{
    if(!node.isSkinnedMesh || !['Ryu_Mandible_Skin','Ryu_Lower_Fangs','Ryu_Upper_Fangs'].includes(node.material.name))return;
    const {skinIndex,skinWeight}=node.geometry.attributes,owner=[];
    for(let i=0;i<skinIndex.count;i++){
      const active=[];
      for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)>.001)active.push(node.skeleton.bones[skinIndex.getComponent(i,k)].name);
      assert.equal(active.length,1,'A tooth must not fold between joints');owner.push(active[0]);
      if(node.material.name==='Ryu_Mandible_Skin'){mandible++;assert.equal(active[0],'Jaw');}
      else{teeth++;assert(['Jaw','Head'].includes(active[0]));sides.add(active[0]);}
    }
    const ids=node.geometry.index;
    for(let i=0;i<ids.count;i+=3)assert.equal(new Set([owner[ids.getX(i)],owner[ids.getX(i+1)],owner[ids.getX(i+2)]]).size,1,'A tooth triangle cannot connect skull to moving jaw');
  });
  assert(mandible>100 && teeth>100);assert.deepEqual([...sides].sort(),['Head','Jaw']);
});

test('skin weights are normalized and the middle belly cannot follow a leg', () => {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const p = new THREE.Vector3();
  let bellySamples = 0;
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    let total = 0;
    for (let k = 0; k < 4; k++) total += skinWeight.getComponent(i, k);
    assert(Math.abs(total - 1) < 0.006, `Unnormalized skin vertex ${i}`);
    if (p.z > 0.17 && p.z < 0.33 && p.y < -0.045 && Math.abs(p.x) < 0.025) {
      bellySamples++;
      for (let k = 0; k < 4; k++) {
        if (skinWeight.getComponent(i, k) > 0.001) assert(mesh.skeleton.bones[skinIndex.getComponent(i, k)].name.startsWith('Spine_'), 'Torso must not stretch toward an elbow');
      }
    }
  }
  assert(bellySamples > 50);
});

test('flight cycle articulates limbs; straight and curved skeleton poses stay bounded', () => {
  const pose = new RyuPose(gltf.scene, gltf.animations);
  const length = (RYU.neck - RYU.tail) / RYU.width * RYU.lengthScale * 100;
  const straight = [{ x: 0, y: 400, z: 0 }, { x: length, y: 400, z: 0 }];
  pose.update(straight, 100, 0, false);
  const leg = mesh.skeleton.bones.find(bone => bone.name === 'Fore_L_Lower');
  const before = leg.quaternion.clone();
  const middle = mesh.skeleton.bones.find(bone => bone.name === 'Spine_16');
  const neck = mesh.skeleton.bones.find(bone => bone.name === 'Spine_32');
  const middleBefore = new THREE.Vector3().setFromMatrixPosition(middle.matrixWorld);
  const neckBefore = new THREE.Vector3().setFromMatrixPosition(neck.matrixWorld);
  pose.update(straight, 100, 0.65, false);
  assert(before.angleTo(leg.quaternion) > 0.2, 'Limb articulation must be visible, not a barely moving pose');
  assert(middleBefore.distanceTo(new THREE.Vector3().setFromMatrixPosition(middle.matrixWorld)) > 15, 'The torso must visibly undulate even without scrolling');
  assert(neckBefore.distanceTo(new THREE.Vector3().setFromMatrixPosition(neck.matrixWorld)) < 1, 'Body motion must articulate around the neck, not translate the whole figure');
  mesh.skeleton.update(); mesh.computeBoundingBox();
  const bounds = mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  assert(bounds.max.x < 2100 && bounds.min.x > -100);
  const curve = [{ x: 0, y: 600, z: 0 }, { x: 400, y: 650, z: 0 }, { x: 800, y: 450, z: 20 }, { x: 1100, y: 100, z: 0 }];
  pose.update(curve, 100, 0.05, false);
  mesh.skeleton.update(); mesh.computeBoundingBox();
  const curved = mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
  assert([...curved.min.toArray(), ...curved.max.toArray()].every(value => Number.isFinite(value) && Math.abs(value) < 3000));
  assert(pose.mouth().direction.length() > 0.99);
  const eye = mesh.skeleton.bones.find(bone => bone.name === 'Eye_L');
  pose.update(straight, 100, 1.7, false);
  let closed = 1;
  for (let i = 0; i < 16; i++) { pose.update(straight, 100, 0.025, false); closed = Math.min(closed, eye.scale.y); }
  assert(closed < 0.15, 'The eye should close during the authored blink');
  pose.update(straight, 100, 0.2, false);
  assert(eye.scale.y > 0.9, 'The eye should reopen after the blink');
  const deformed = new Float64Array(restPositions.length);
  const vertex = new THREE.Vector3();
  const distance = (array, a, b) => Math.hypot(array[a * 3] - array[b * 3], array[a * 3 + 1] - array[b * 3 + 1], array[a * 3 + 2] - array[b * 3 + 2]);
  let maximumStretch = 0;
  let maximumTailStretch = 0;
  const inspectedVertices = new Set([...footVertices, ...tailVertices]);
  for (let sample = 0; sample < 12; sample++) {
    pose.update(curve, 100, 7.5 / 12, false);
    mesh.skeleton.update();
    for (const id of inspectedVertices) mesh.getVertexPosition(id, vertex).applyMatrix4(mesh.matrixWorld).toArray(deformed, id * 3);
    for (const ids of footTriangles) for (let k = 0; k < 3; k++) {
      const a = ids[k], b = ids[(k + 1) % 3], restLength = distance(restPositions, a, b);
      if (restLength < 0.00008) continue;
      maximumStretch = Math.max(maximumStretch, distance(deformed, a, b) / (restLength * 100 / RYU.width));
    }
    for (const ids of tailTriangles) for (let k = 0; k < 3; k++) {
      const a = ids[k], b = ids[(k + 1) % 3], restLength = distance(restPositions, a, b);
      if (restLength < 0.00008) continue;
      maximumTailStretch = Math.max(maximumTailStretch, distance(deformed, a, b) / (restLength * 100 / RYU.width));
    }
  }
  assert(maximumStretch < 1.12, `Claw triangles stretch during flight: ${maximumStretch.toFixed(3)}x`);
  assert(maximumTailStretch < 4, `A tail lock stretches into a spike: ${maximumTailStretch.toFixed(3)}x`);
  const returnTurn = [{ x: 0, y: 650, z: 0 }, { x: 800, y: 650, z: 0 }, { x: 850, y: 250, z: 0 }, { x: 450, y: 250, z: 0 }];
  pose.update(returnTurn, 100, 0.05, false);
  for (const { bone, up, forward } of restFrames) {
    const tangent = forward.clone().transformDirection(bone.matrixWorld);
    if (Math.abs(tangent.x) > 0.7) assert(up.clone().transformDirection(bone.matrixWorld).y > 0.3, 'The returning torso must not roll its belly above its back');
  }
  pose.dispose();
});

test('new whiskers and tail locks are closed solids with flexible, bounded chains', async () => {
  const copy=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const details=[];copy.scene.traverse(node=>{if(node.isSkinnedMesh && ['Ryu_Sculpted_Locks','Ryu_Whisker_Silk'].includes(node.material.name))details.push(node)});
  assert.equal(details.length,2);
  const saved=details.map(node=>{
    const position=node.geometry.attributes.position,ids=node.geometry.index,points=[],edges=new Map();
    if(node.material.name==='Ryu_Sculpted_Locks'){
      const bounds=new THREE.Box3(),vertex=new THREE.Vector3();
      for(let i=0;i<position.count;i++)bounds.expandByPoint(vertex.fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld));
      assert(bounds.max.x-bounds.min.x<.10,'A dragon tuft must not spread into a wide fin');
    }
    const key=i=>new THREE.Vector3().fromBufferAttribute(position,i).toArray().map(v=>v.toFixed(6)).join(',')+'|'+node.skeleton.bones[node.geometry.attributes.skinIndex.getX(i)].name.replace(/_[0-4]$/,'');
    for(let i=0;i<position.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld));
    for(let i=0;i<ids.count;i+=3)for(let k=0;k<3;k++){
      const pair=[key(ids.getX(i+k)),key(ids.getX(i+(k+1)%3))].sort().join('|');edges.set(pair,(edges.get(pair)||0)+1);
    }
    // Quantization can merge coincident tip edges; every edge must still be paired.
    assert([...edges.values()].every(count=>count>=2 && count%2===0),'Rounded detail meshes must have closed caps and no open ribbon edges');
    return {node,points};
  });
  const pose=new RyuPose(copy.scene,copy.animations),path=[{x:0,y:400,z:0},{x:1500,y:400,z:0}];
  pose.update(path,100,0,false);
  const bones=saved[0].node.skeleton.bones,tip=bones.find(b=>b.name==='Whisker_L_4'),lock=bones.find(b=>b.name==='TailLock_00_3');
  const initial=[tip.quaternion.clone(),lock.quaternion.clone()];
  pose.update(path,100,.65,false);
  assert(initial[0].angleTo(tip.quaternion)>.01);assert(initial[1].angleTo(lock.quaternion)>.01);
  let stretch=0;
  for(let t=0;t<12;t++){
    pose.update(path,100,7.5/12,false);
    for(const {node,points} of saved){
      node.skeleton.update();const id=node.geometry.index,vertex=new THREE.Vector3(),out=points.map((_,i)=>node.getVertexPosition(i,vertex).applyMatrix4(node.matrixWorld).clone());
      for(let i=0;i<id.count;i+=3)for(let k=0;k<3;k++){
        const a=id.getX(i+k),b=id.getX(i+(k+1)%3),rest=points[a].distanceTo(points[b]);
        if(rest>.00008)stretch=Math.max(stretch,out[a].distanceTo(out[b])/(rest*100/RYU.width));
      }
    }
  }
  assert(stretch<1.4,`New detail stretches into a spike: ${stretch.toFixed(3)}x`);pose.dispose();
});
