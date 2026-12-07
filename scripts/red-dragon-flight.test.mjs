import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Vector3 } from 'three';
import { loadGeometry } from './crimson-test-loader.mjs';
import { RyuPose } from '../src/dragon/rigPose.ts';

// Node can exercise the rig without decoding the embedded WebP images.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
const asset = await loadGeometry(await readFile('public/models/red-chinese-dragon.glb'));
assert.equal(asset.animations.length, 1);
assert.equal(asset.animations[0].name, 'Hair Wave Loop');
assert.equal(asset.animations[0].tracks.length, 21);

const rig = new RyuPose(asset.scene, asset.animations);
const mane = asset.scene.getObjectByName('ManeCrown03');
const tuft = asset.scene.getObjectByName('TuftCenter03');
const neck = asset.scene.getObjectByName('Neck02');
const paths = [
  [{ x: 0, y: 400, z: 0 }, { x: 1200, y: 400, z: 0 }],
  [{ x: 0, y: 650, z: 0 }, { x: 800, y: 650, z: 0 },
   { x: 850, y: 250, z: 0 }, { x: 450, y: 250, z: 0 }],
];

for (const path of paths) {
  const end = path.at(-1);
  rig.update(path, 90, 0, false, true);
  assert(neck.getWorldPosition(new Vector3()).distanceTo(new Vector3(end.x, -end.y, end.z)) < 15);
  const mouth = rig.mouth();
  assert(mouth.position.toArray().every(Number.isFinite));
  assert(mouth.direction.length() > .99);

  const maneRotation = mane.quaternion.clone();
  const tuftRotation = tuft.quaternion.clone();
  rig.update(path, 90, .65, false, true);
  assert(mane.quaternion.angleTo(maneRotation) > .01);
  assert(tuft.quaternion.angleTo(tuftRotation) > .01);
  const paused = mane.quaternion.clone();
  rig.update(path, 90, .65, true, true);
  assert(mane.quaternion.angleTo(paused) < .0001);
}
rig.dispose();
