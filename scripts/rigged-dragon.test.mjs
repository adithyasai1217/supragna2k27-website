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

test('rigged derivative retains all triangles and original embedded texture bytes', () => {
  assert.deepEqual(textureHashes(asset), textureHashes(original));
  assert.equal(asset.json.skins[0].joints.length, 51);
  assert.equal(asset.json.accessors[asset.json.meshes[0].primitives[0].indices].count / 3, 572232);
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
  pose.dispose();
});
