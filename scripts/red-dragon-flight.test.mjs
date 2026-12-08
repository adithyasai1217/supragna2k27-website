import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Quaternion, Vector3 } from 'three';
import { loadGeometry } from './crimson-test-loader.mjs';
import { SCROLL_SWIM_PERIOD } from '../src/dragon/spineLength.ts';
import { RyuPose } from '../src/dragon/rigPose.ts';
import { aboutSchoolExit, aboutSchoolExitLane } from '../src/dragon/aboutFlight.ts';
import { Path, ctrlLength } from '../src/dragon/path.ts';

// Node can exercise the rig without decoding the embedded WebP images.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1 });
const asset = await loadGeometry(await readFile('public/models/red-chinese-dragon.glb'));
assert.equal(asset.animations.length, 1);
assert.equal(asset.animations[0].name, 'Hair and Paw Motion');
assert.equal(asset.animations[0].tracks.length, 38);

const rig = new RyuPose(asset.scene, asset.animations);
const mane = asset.scene.getObjectByName('ManeCrown03');
const tuft = asset.scene.getObjectByName('TuftCenter03');
const neck = asset.scene.getObjectByName('Neck02');
const jaw = asset.scene.getObjectByName('Jaw');
const foreleg = asset.scene.getObjectByName('ForeLowerL');
const tail = asset.scene.getObjectByName('Tail09');
const irises = [];
const fangRows = [];
asset.scene.traverse(node => {
  if (node.isSkinnedMesh && node.material.name === 'Golden Amber Iris') irises.push(node);
  if (node.isSkinnedMesh && node.material.name === 'Warm Ivory Enamel') fangRows.push(node);
});
assert.equal(irises.length, 2, 'Both golden irises must be exported');
assert(irises.every(iris => iris.geometry.hasAttribute('color')), 'Preserve the iris and pupil colors');
assert.equal(fangRows.length, 2, 'Export modeled teeth on both jaws');
const boundFangJoints = fangRows.map(row => {
  const { skinIndex, skinWeight } = row.geometry.attributes;
  const index = skinIndex.getX(0);
  for (let i = 0; i < skinIndex.count; i++) {
    assert.equal(skinIndex.getX(i), index);
    assert(skinWeight.getX(i) > .999, 'Each fang must stay rigid with its jaw');
  }
  return row.skeleton.bones[index].name;
});
assert.deepEqual(boundFangJoints.sort(), ['Head', 'Jaw']);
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
  const legRotation = foreleg.quaternion.clone();
  const tailPosition = tail.getWorldPosition(new Vector3());
  rig.update(path, 90, .65, false, true);
  assert(mane.quaternion.angleTo(maneRotation) > .01);
  assert(tuft.quaternion.angleTo(tuftRotation) > .01);
  assert(foreleg.quaternion.angleTo(legRotation) > .01);
  assert(tail.getWorldPosition(new Vector3()).distanceTo(tailPosition) > 10);
  assert(neck.getWorldPosition(new Vector3()).distanceTo(new Vector3(end.x, -end.y, end.z)) < 15);
  const paused = mane.quaternion.clone();
  rig.update(path, 90, .65, true, true);
  assert(mane.quaternion.angleTo(paused) < .0001);
}

// A fixed route exposes motion inside the body independently of scrolling.
const samples = ['Neck02', 'Chest', 'Pelvis', 'Tail05', 'Tail09'].map(name => ({
  bone: asset.scene.getObjectByName(name),
  positions: [],
}));
const frameCount = 120;
for (let frame = 0; frame < frameCount; frame++) {
  rig.update(paths[0], 90, SCROLL_SWIM_PERIOD / frameCount, false);
  for (const sample of samples) sample.positions.push(sample.bone.getWorldPosition(new Vector3()));
}
const [neckWave, chestWave, hipWave, midTailWave, tailWave] = samples.map(({ positions }) => {
  const height = positions.map(point => point.y);
  const depth = positions.map(point => point.z);
  return {
    amount: Math.max(...height) - Math.min(...height),
    depth: Math.max(...depth) - Math.min(...depth),
    peak: height.indexOf(Math.max(...height)),
  };
});
assert(neckWave.amount < 5, 'The head anchor should stay steady');
assert(chestWave.amount > 18, 'The chest should visibly flex even on a fixed route');
assert(hipWave.amount > chestWave.amount * 1.6, 'The wave should grow through the hips');
assert(tailWave.amount > hipWave.amount * 1.15 && tailWave.depth > 20, 'The tail should follow through in three dimensions');
for (const [first, next] of [[chestWave, hipWave], [hipWave, midTailWave], [midTailWave, tailWave]]) {
  const delay = (next.peak - first.peak + frameCount) % frameCount;
  assert(delay > 8 && delay < 60, 'The bend should travel from chest toward tail');
}

rig.dispose();

const preview = await loadGeometry(await readFile('public/models/red-chinese-dragon.glb'));
const breath = new RyuPose(preview.scene, preview.animations);
const breathJaw = preview.scene.getObjectByName(jaw.name);
let skin;
preview.scene.traverse(node => {
  if (node.isSkinnedMesh && node.geometry.attributes.position.count > (skin?.geometry.attributes.position.count ?? 0)) skin = node;
});
const joint = skin.skeleton.bones.indexOf(breathJaw);
assert(joint >= 0, 'The jaw must be bound to the skin');
const { skinIndex, skinWeight } = skin.geometry.attributes;
const teeth = [];
for (let i = 0; i < skinIndex.count && teeth.length < 12; i++) {
  if (skinIndex.getX(i) === joint && skinWeight.getX(i) > .95) teeth.push(i);
}
assert.equal(teeth.length, 12);
const sampleJaw = () => {
  skin.skeleton.update();
  return teeth.map(i => skin.getVertexPosition(i, new Vector3()).applyMatrix4(skin.matrixWorld));
};
breath.update(paths[0], 90, 0, false);
const closed = breathJaw.quaternion.clone();
const closedPoints = sampleJaw();
breath.update(paths[0], 90, 1.8, false);
assert(breathJaw.quaternion.angleTo(closed) > .30, 'The jaw must open during the breath');
assert(sampleJaw().some((point, i) => point.distanceTo(closedPoints[i]) > 5), 'The lower jaw geometry must move');
breath.update(paths[0], 90, 2.1, false);
assert(breathJaw.quaternion.angleTo(closed) < .001, 'The jaw must settle after the breath');

const pawNames = ['ForePawL', 'ForePawR', 'HindPawL', 'HindPawR'];
const toeNames = pawNames.flatMap(name => Array.from({ length: 4 }, (_, i) => name.replace('Paw', `Toe0${i + 1}`)));
for (const name of [...pawNames, ...toeNames]) {
  const paw = preview.scene.getObjectByName(name);
  assert(paw?.isBone, `Missing articulated joint ${name}`);
  const pawIndex = skin.skeleton.bones.indexOf(paw);
  const tips = [];
  for (let i = 0; i < skinIndex.count && tips.length < 24; i++) {
    if (skinIndex.getX(i) === pawIndex && skinWeight.getX(i) > .995) tips.push(i);
  }
  assert.equal(tips.length, 24, `The claws must be attached to ${name}`);
  const sampleTips = () => {
    skin.skeleton.update();
    const inverse = paw.matrixWorld.clone().invert();
    return tips.map(i => skin.getVertexPosition(i, new Vector3()).applyMatrix4(skin.matrixWorld).applyMatrix4(inverse));
  };
  breath.update(paths[0], 90, 0, true);
  const resting = sampleTips();
  breath.update(paths[1], 90, .25, false, true);
  assert(sampleTips().every((tip, i) => tip.distanceTo(resting[i]) < .004), `Claws stretch during flight on ${name}`);
}
for (const name of ['ForeToe02L', 'HindToe03R', 'ForePawL', 'HindPawR']) {
  const bone = preview.scene.getObjectByName(name);
  const start = bone.quaternion.clone();
  const motion = [];
  for (let i = 0; i < 28; i++) {
    breath.update(paths[0], 90, 1.4 / 28, false, true);
    motion.push(bone.quaternion.angleTo(start));
  }
  assert(Math.max(...motion) > .12, `${name} must flex visibly`);
  assert(motion.at(-1) < .001, `${name} must release at the end of its stroke`);
}
breath.dispose();

// Replay the desktop About turn from the leftmost school into Patrons.
const about = await loadGeometry(await readFile('public/models/red-chinese-dragon.glb'));
const skull = about.scene.getObjectByName('Head');
const dorsal = new Vector3(0, 1, 0).transformDirection(skull.matrixWorld.clone().invert());
const aboutPose = new RyuPose(about.scene, about.animations);
for (const viewport of [1024, 1280, 1644, 2062]) {
  const width = Math.min(144, viewport * .105);
  const medallion = viewport * .20;
  const school = { x: medallion + width * .60, y: 1250 };
  const committee = { x: aboutSchoolExitLane(medallion, viewport * .14 + width, width), y: 1790 };
  const path = new Path([
    { x: viewport * .75, y: 1240 }, { x: viewport * .43, y: 1230 }, school,
    ...aboutSchoolExit(school, committee), committee, { x: committee.x, y: 2240 },
  ]);
  const profileDistance = ctrlLength(path, 1);
  const length = width * 15.9;
  let previous;
  for (let head = ctrlLength(path, 2) - width; head <= path.length; head += width * .09) {
    const points = path.glide(head - length, head, width * .24, width * 2.5).map(p => ({ ...p, z: 0 }));
    aboutPose.update(points, width, 0, true, false, (profileDistance - head + length) / length);
    const rotation = new Quaternion();
    skull.getWorldQuaternion(rotation);
    if (previous) assert(rotation.angleTo(previous) < .16, `The skull snaps during the About descent at ${viewport}px`);
    previous = rotation;
    if (head > ctrlLength(path, 3)) {
      assert(Math.abs(dorsal.clone().transformDirection(skull.matrixWorld).z) < .40, 'The head should stay mostly side-on through Patrons');
      assert(skull.getWorldPosition(new Vector3()).x > width * .25, 'Keep the skull clear of the left viewport edge');
    }
  }
}
aboutPose.dispose();
