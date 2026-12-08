import * as THREE from 'three';
import { routeDirection } from './routeRotation.ts';
import { fixedLengthSpine, scrollBodyLength, SCROLL_SWIM_PERIOD } from './spineLength.ts';

export const RYU = { tail: -0.949386, neck: 0.64, width: 0.12, lengthScale: 1.2, crimsonSize: 0.78 };
export type RigPoint = { x: number; y: number; z: number };
type DetailJoint = { bone: THREE.Bone; rest: THREE.Quaternion; axis: THREE.Vector3; station: number; delay: number; strength: number; toe: boolean };

// The neck initiates each stroke. Each point behind it reaches the same
// part of the stroke a little later.
const swimPhase = (clock: number, u: number) => clock - (1 - u) * Math.PI * 2.35;

function swimAmplitude(u: number) {
  const trail = 1 - u;
  return 0.58 * Math.sin(Math.PI * trail) + 0.86 * trail ** 1.65;
}

const turnProfile = (start: number | undefined, u: number) =>
  start === undefined ? 0 : THREE.MathUtils.smoothstep(u, start - 0.10, start + 0.12);

/** Layout and route updates can briefly supply an empty or collapsed spine. */
export function usableSpine(points: readonly RigPoint[], width?: number) {
  if (points.length < 2 || (width !== undefined && (!Number.isFinite(width) || width <= 0))) return false;
  let hasLength = false;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || !Number.isFinite(point.z)) return false;
    if (i > 0) {
      const previous = points[i - 1];
      const distance = Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z);
      if (!Number.isFinite(distance)) return false;
      hasLength ||= distance > 0.0001;
    }
  }
  return hasLength;
}

/** Drives a real Blender armature. Detail bones keep their authored flight cycle. */
export class RyuPose {
  private mixer: THREE.AnimationMixer;
  private spine: { bone: THREE.Bone; rest: THREE.Matrix4; z: number; sourceInverse?: THREE.Matrix4 }[] = [];
  private facing = new THREE.Vector3();
  private headFirst: typeof this.spine = [];
  private scrollFrames = new Map<THREE.Bone, { position: THREE.Vector3; normal: THREE.Vector3; side: THREE.Vector3; tangent: THREE.Vector3 }>();
  private profileAngles = new Map<number, number>();
  private transport = new THREE.Quaternion();
  private previousNormal = new THREE.Vector3();
  private previousTangent = new THREE.Vector3();
  private desiredNormal = new THREE.Vector3();
  private rollCross = new THREE.Vector3();
  private native = false;
  private redDragon = false;
  private jaw?: THREE.Bone;
  private head?: THREE.Bone;
  private jawRotation = new THREE.Quaternion();
  private jawAxis = new THREE.Vector3(1, 0, 0);
  private jawRest = new THREE.Quaternion();
  private detailJoints: DetailJoint[] = [];
  private detailRotation = new THREE.Quaternion();
  private actor: THREE.Object3D;
  private curve = new THREE.CatmullRomCurve3();
  private scale = 1;
  private time = 0;
  private frame = new THREE.Matrix4();
  private inverse = new THREE.Matrix4();
  private tangent = new THREE.Vector3();
  private ahead = new THREE.Vector3();
  private behind = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private profileNormal = new THREE.Vector3();
  private side = new THREE.Vector3();
  private position = new THREE.Vector3();
  private routeHead = new THREE.Vector3();
  private offset = new THREE.Vector3();
  private mouthPoint = new THREE.Vector3();
  private mouthDirection = new THREE.Vector3();
  private mouthLocal = new THREE.Vector3();
  private forwardLocal = new THREE.Vector3();
  private tailPlumes: { bone: THREE.Bone; axis: THREE.Vector3 }[] = [];
  private plumeRotation = new THREE.Quaternion();

  constructor(actor: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.actor = actor;
    actor.updateMatrixWorld(true);
    this.redDragon = Boolean(actor.getObjectByName('Pelvis'));
    actor.traverse(node => {
      if (!(node instanceof THREE.Bone)) return;
      if (this.redDragon && /^(?:Pelvis|Chest|(?:Spine|Neck|Tail)[._]?\d{2})$/.test(node.name)) {
        const rest = node.matrixWorld.clone();
        const sourceZ = new THREE.Vector3().setFromMatrixPosition(rest).z;
        // The Blender rig faces +Z after glTF export. Keep its neck height and
        // attach the route endpoints at the first tuft joint and upper neck.
        const u = THREE.MathUtils.inverseLerp(-0.79, 0.685, sourceZ);
        const z = THREE.MathUtils.lerp(RYU.tail, RYU.neck, u);
        const sourceInverse = new THREE.Matrix4().makeTranslation(0, 0, -sourceZ);
        this.spine.push({ bone: node, rest, z, sourceInverse });
        node.matrixAutoUpdate = false;
      } else if (/^(?:Native)?Spine_\d+$/.test(node.name)) {
        const rest = node.matrixWorld.clone();
        const native = node.name.startsWith('NativeSpine_');
        this.native ||= native;
        const z = native ? RYU.tail + Number(node.name.split('_')[1]) / 32 * (RYU.neck - RYU.tail) : new THREE.Vector3().setFromMatrixPosition(rest).z;
        this.spine.push({ bone: node, rest, z });
        node.matrixAutoUpdate = false;
      } else if (node.name === 'Jaw') this.jaw = node;
      else if (node.name === 'Head') this.head = node;

      if (this.redDragon) {
        const leg = /^(Fore|Hind)(Upper|Lower|Paw|Toe0[1-4])([LR])$/.exec(node.name);
        if (leg || node.name === 'Head') {
          const station = leg ? (leg[1] === 'Hind' ? 0.68 : 0.91) : 1;
          const toe = leg?.[2].startsWith('Toe') ?? false;
          const delay = leg ? (leg[3] === 'R' ? 0.82 : 0.20)
            + (toe ? 0.72 + Number(leg[2].at(-1)) * 0.13 : leg[2] === 'Upper' ? 0 : leg[2] === 'Lower' ? 0.42 : 0.65) : 0.24;
          const strength = leg ? (toe ? 0.32 : leg[2] === 'Paw' ? 0.105 : 0.13) : -0.029;
          const axis = new THREE.Vector3(1, 0, 0);
          if (toe) {
            const forward = new THREE.Vector3(0, 1, 0).transformDirection(node.matrixWorld);
            axis.set(0, 1, 0).cross(forward).normalize();
          }
          axis.transformDirection(node.matrixWorld.clone().invert());
          this.detailJoints.push({ bone: node, rest: node.quaternion.clone(), axis, station, delay, strength, toe });
        }
      }
    });
    // The new rig branches at the pelvis. Process parents before children.
    if (!this.redDragon) this.spine.sort((a, b) => a.z - b.z);
    actor.traverse(node => {
      if (node instanceof THREE.Bone && /^Tail_Plume_[01]$/.test(node.name)) {
        this.tailPlumes.push({ bone: node, axis: new THREE.Vector3(0, 0, -1).transformDirection(node.matrixWorld.clone().invert()) });
      }
    });
    if (!this.head || !this.jaw || this.spine.length !== (this.redDragon ? 15 : 33)) {
      throw new Error('Dragon armature is incomplete');
    }
    if (this.native) {
      const positions = this.spine.map(item => new THREE.Vector3().setFromMatrixPosition(item.rest));
      for (let i = 0; i < this.spine.length; i++) {
        const u = i / 32;
        const tangent = i === 32 ? new THREE.Vector3(1, 0, 0) : positions[i + 1].clone().sub(positions[i]).normalize();
        // Undo the native curled bind pose, including its neck turn, before
        // applying the existing website route. The dorsal side stays upright.
        const roll = Math.PI * THREE.MathUtils.smoothstep(u, 0.81, 0.98);
        const planeNormal = new THREE.Vector3(tangent.y, -tangent.x, 0).normalize();
        const depthNormal = planeNormal.clone().cross(tangent).normalize();
        const normal = planeNormal.multiplyScalar(Math.cos(roll)).addScaledVector(depthNormal, Math.sin(roll)).normalize();
        const side = normal.clone().cross(tangent).normalize();
        this.spine[i].sourceInverse = new THREE.Matrix4().makeBasis(side, normal, tangent).setPosition(positions[i]).invert();
      }
    }
    if (this.redDragon) {
      this.headFirst = [...this.spine].sort((a, b) => b.z - a.z);
      for (const item of this.headFirst) this.scrollFrames.set(item.bone, { position: new THREE.Vector3(), normal: new THREE.Vector3(), side: new THREE.Vector3(), tangent: new THREE.Vector3() });
    }
    const inverseHead = this.head.matrixWorld.clone().invert();
    if (this.native) this.jawAxis.set(0, 0, -1).transformDirection(this.jaw.matrixWorld.clone().invert());
    if (this.redDragon) {
      this.jawAxis.transformDirection(this.jaw.matrixWorld.clone().invert());
      this.jawRest.copy(this.jaw.quaternion);
    }
    const mouth = this.redDragon ? new THREE.Vector3(0, 0.058, 0.923)
      : this.native ? new THREE.Vector3(-0.31, 0.165, 0) : new THREE.Vector3(0, 0.065, 0.94);
    this.mouthLocal.copy(mouth).applyMatrix4(inverseHead);
    this.forwardLocal.copy(this.native ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1)).transformDirection(inverseHead);
    this.mixer = new THREE.AnimationMixer(actor);
    for (const clip of clips) this.mixer.clipAction(clip).play();
  }

  update(points: RigPoint[], width: number, dt: number, reduced: boolean, flight = false, profileStart?: number) {
    if (!usableSpine(points, width)) return;
    const displaySize = this.native || this.redDragon ? RYU.crimsonSize : 1;
    this.scale = width * displaySize / (this.native || this.redDragon ? 0.14 : RYU.width);
    if (!reduced) this.time += dt;
    const swimClock = this.time * Math.PI * 2 / (flight ? 1.4 : SCROLL_SWIM_PERIOD);
    this.mixer.setTime(this.time);
    if (this.native && flight && !reduced) {
      for (let i = 0; i < this.tailPlumes.length; i++) {
        const { bone, axis } = this.tailPlumes[i];
        this.plumeRotation.setFromAxisAngle(axis, (i === 0 ? 0.20 : 0.30) * Math.sin(this.time * Math.PI * 2 / 0.95 - i * 0.9));
        bone.quaternion.multiply(this.plumeRotation);
      }
    }
    // Hold the jaw open on its authored hinge during the transition's fire jet.
    if (this.redDragon && this.jaw) {
      const opening = reduced ? -0.20 : flight ? 0.24 : -0.26 + this.jawOpen(false) * 0.73;
      this.jawRotation.setFromAxisAngle(this.jawAxis, opening);
      this.jaw.quaternion.copy(this.jawRest).multiply(this.jawRotation);
      for (const joint of this.detailJoints) {
        const amplitude = reduced ? 0 : joint.strength * (flight ? 1.25 : 0.85);
        const phase = swimPhase(swimClock, joint.station) - joint.delay;
        const stroke = joint.toe ? (0.5 - 0.5 * Math.cos(phase)) ** 1.45
          : Math.sin(phase) + 0.16 * Math.sin(phase * 2 - 0.65);
        this.detailRotation.setFromAxisAngle(joint.axis, amplitude * stroke);
        joint.bone.quaternion.copy(joint.rest).multiply(this.detailRotation);
      }
    } else if (flight && this.jaw) {
      this.jawRotation.setFromAxisAngle(this.jawAxis, this.native ? 0.24 : 0.065);
      if (this.native) this.jaw.quaternion.copy(this.jawRotation);
      else this.jaw.quaternion.multiply(this.jawRotation);
    }
    this.curve.points = points.map(p => new THREE.Vector3(p.x, -p.y, p.z));
    if (this.redDragon && !flight) {
      this.curve.points = fixedLengthSpine(this.curve.points, scrollBodyLength(width)).map(point => new THREE.Vector3(point.x, point.y, point.z));
    }
    this.curve.curveType = 'centripetal';
    this.curve.updateArcLengths();
    if (!reduced) {
      // Apply locomotion after the scroll route is built. The route previously
      // replaced the authored spine keys, leaving only tiny limb movements.
      const animated = Array.from({ length: 65 }, (_, i) => {
        const u = i / 64;
        const point = this.curve.getPointAt(u);
        const tangent = this.curve.getTangentAt(u).normalize();
        const lateral = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
        if (this.redDragon) {
          const phase = swimPhase(swimClock, u);
          const amplitude = width * swimAmplitude(u) * (flight ? 1.04 : 0.79) * (1 - turnProfile(profileStart, u) * 0.32);
          // Put the depth stroke a quarter cycle behind the lateral stroke.
          point.z += Math.cos(phase) * amplitude * 0.30;
          return point.addScaledVector(lateral, Math.sin(phase) * amplitude);
        }
        const envelope = flight ? Math.sin(Math.PI * u) ** 1.4 * 0.36 + (1 - u) ** 3 * 1.25 : Math.sin(Math.PI * u) ** 1.4 * 0.42;
        // During the short crossing, propagate motion from neck to tail and
        // keep the trailing endpoint alive instead of pinning its wave to zero.
        const phase = flight ? u * Math.PI * 2.2 + this.time * Math.PI * 2 / 0.95 : u * Math.PI * 2.5 - this.time * Math.PI * 2 / 3.2;
        return point.clone().addScaledVector(lateral, Math.sin(phase) * width * envelope)
          .add(new THREE.Vector3(0, 0, Math.cos(phase) * width * 0.06 * envelope));
      });
      this.curve.points = animated;
    }
    if (this.redDragon && !flight) {
      const length = scrollBodyLength(width);
      // Keep route positions intact. Reconstructing a body from filtered
      // headings moved its tail onto a different path during every turn.
      this.curve.points = fixedLengthSpine(this.curve.points, length).map(point => new THREE.Vector3(point.x, point.y, point.z));
    }
    const evenlySampled = this.redDragon && !reduced;
    if (!evenlySampled) this.curve.updateArcLengths();
    this.curve.getPoint(1, this.routeHead);
    this.actor.updateMatrixWorld(true);
    if (this.redDragon && !flight) {
      // Transport one frame down the chain instead of independently rolling each joint.
      // This prevents a camera-facing correction from turning adjacent skin sections inside out.
      let previousU = 1;
      for (const [index, item] of this.headFirst.entries()) {
        const u = THREE.MathUtils.clamp((item.z - RYU.tail) / (RYU.neck - RYU.tail), 0, 1);
        const profile = turnProfile(profileStart, u);
        this.basis(u, evenlySampled, profile, true);
        const prior = this.scrollFrames.get(item.bone)!;
        routeDirection(prior.tangent, this.tangent, dt, reduced, this.facing);
        this.transport.setFromUnitVectors(this.tangent, this.facing);
        this.normal.applyQuaternion(this.transport).normalize();
        this.tangent.copy(this.facing);
        if (evenlySampled) this.normal.applyAxisAngle(this.tangent, -Math.cos(swimPhase(swimClock, u)) * swimAmplitude(u) * .18 * (1 - profile * .55));
        if (!index && !reduced && dt > 0) {
          const previous = this.scrollFrames.get(item.bone)!;
          if (previous.normal.lengthSq() > .5) {
            this.desiredNormal.copy(this.normal);
            this.transport.setFromUnitVectors(previous.tangent, this.tangent);
            this.normal.copy(previous.normal).applyQuaternion(this.transport).normalize();
            this.rollCross.crossVectors(this.normal, this.desiredNormal);
            const roll = Math.atan2(this.tangent.dot(this.rollCross), this.normal.dot(this.desiredNormal));
            this.normal.applyAxisAngle(this.tangent, THREE.MathUtils.clamp(roll, -dt * 2.4, dt * 2.4));
          }
        }
        if (index) {
          this.desiredNormal.copy(this.normal);
          this.transport.setFromUnitVectors(this.previousTangent, this.tangent);
          this.normal.copy(this.previousNormal).applyQuaternion(this.transport).normalize();
          this.rollCross.crossVectors(this.normal, this.desiredNormal);
          const roll = Math.atan2(this.tangent.dot(this.rollCross), this.normal.dot(this.desiredNormal));
          const limit = (previousU - u) * scrollBodyLength(width) / (width * 4);
          this.normal.applyAxisAngle(this.tangent, THREE.MathUtils.clamp(roll, -limit, limit));
        }
        this.side.crossVectors(this.normal, this.tangent).normalize();
        const cached = this.scrollFrames.get(item.bone)!;
        cached.position.copy(this.position); cached.normal.copy(this.normal);
        cached.side.copy(this.side); cached.tangent.copy(this.tangent);
        this.previousNormal.copy(this.normal); this.previousTangent.copy(this.tangent); previousU = u;
      }
    }
    for (const item of this.spine) {
      const u = THREE.MathUtils.clamp((item.z - RYU.tail) / (RYU.neck - RYU.tail), 0, 1);
      // Contract the complete silhouette, rather than trimming a curved route
      // and pulling the curled plume towards the face. Keep the head anchored.
      const profile = turnProfile(profileStart, u);
      const cached = this.redDragon && !flight ? this.scrollFrames.get(item.bone) : undefined;
      if (cached) {
        this.position.copy(cached.position); this.normal.copy(cached.normal);
        this.side.copy(cached.side); this.tangent.copy(cached.tangent);
      } else {
        this.basis(u, evenlySampled, profile);
        if (evenlySampled) {
          const phase = swimPhase(swimClock, u);
          this.normal.applyAxisAngle(this.tangent, -Math.cos(phase) * swimAmplitude(u) * 0.18 * (1 - profile * 0.55));
          this.side.crossVectors(this.normal, this.tangent).normalize();
        }
      }
      this.position.lerp(this.routeHead, 1 - displaySize);
      // Small radial expansion produces breathing without changing spine length.
      const breathStrength = this.redDragon ? 0.026 * Math.exp(-((u - 0.86) ** 2) / 0.035) : 0.012;
      const breath = reduced ? 1 : 1 + breathStrength * Math.sin(this.time * Math.PI * 2 / 3.75 + u * 0.7);
      this.side.multiplyScalar(this.scale * breath);
      this.normal.multiplyScalar(this.scale * breath);
      this.tangent.multiplyScalar(this.scale);
      this.frame.makeBasis(this.side, this.normal, this.tangent);
      let world: THREE.Matrix4;
      if (item.sourceInverse) {
        this.frame.setPosition(this.position);
        world = this.frame.clone().multiply(item.sourceInverse).multiply(item.rest);
      } else {
        this.offset.set(0, 0, item.z).applyMatrix4(this.frame);
        this.frame.setPosition(this.position.clone().sub(this.offset));
        world = this.frame.clone().multiply(item.rest);
      }
      this.inverse.copy(item.bone.parent!.matrixWorld).invert();
      item.bone.matrix.multiplyMatrices(this.inverse, world);
      item.bone.matrixWorldNeedsUpdate = true;
      item.bone.updateMatrixWorld(true);
    }
    this.actor.updateMatrixWorld(true);
    // Anchor fire to the animated skull, rather than an estimate along the path.
    this.mouthPoint.copy(this.mouthLocal).applyMatrix4(this.head!.matrixWorld);
    this.mouthDirection.copy(this.forwardLocal).transformDirection(this.head!.matrixWorld);
  }

  private basis(u: number, evenlySampled: boolean, profile: number, stableProfile = false) {
    if (evenlySampled) {
      // The wave was sampled at equal distances on the route. Keeping those
      // samples fixed prevents the paws and spine from sliding along each bend.
      this.curve.getPoint(u, this.position);
      this.curve.getPoint(Math.max(0, u - 0.025), this.behind);
      this.curve.getPoint(Math.min(1, u + 0.025), this.ahead);
      this.tangent.subVectors(this.ahead, this.behind).normalize();
    } else {
      this.curve.getPointAt(u, this.position);
      this.curve.getTangentAt(u, this.tangent).normalize();
    }
    if (!this.native && !this.redDragon) {
      // The archived straight rig uses its original upright bind convention.
      this.normal.set(0, 1, 0.22).addScaledVector(this.tangent, -(this.tangent.y + this.tangent.z * 0.22)).normalize();
      if (this.normal.lengthSq() < 0.000001) this.normal.set(0, 0, 1).addScaledVector(this.tangent, -this.tangent.z).normalize();
      this.side.crossVectors(this.tangent, this.normal).normalize().negate();
      return;
    }
    // Bank through depth while changing direction, keeping the back above
    // the belly on both horizontal legs. A fixed camera-facing frame inverted
    // returning flight; projected world-up snapped near vertical tangents.
    const headingLength = Math.hypot(this.tangent.x, this.tangent.y);
    const hx = headingLength > 0.0001 ? this.tangent.x / headingLength : 1;
    const hy = headingLength > 0.0001 ? this.tangent.y / headingLength : 0;
    this.normal.set(-hy * hx, hx * hx, this.redDragon ? hy * hy : Math.abs(hy));
    this.normal.addScaledVector(this.tangent, -this.normal.dot(this.tangent)).normalize();
    // Show the side of the head and paws through steep climbs and dives.
    // The roll grows continuously from zero on horizontal runs.
    if (this.redDragon) {
      this.normal.applyAxisAngle(this.tangent, 0.72 * hy ** 3);
      if (profile > 0 && headingLength > 0.0001) {
        // This descent follows a left-hand turn in the screen plane. Keep
        // the belly and back in profile instead of rolling toward the camera.
        this.profileNormal.set(hy, -hx, 0);
        if (stableProfile) {
          // Rotate through opposing directions instead of interpolating through a zero-length normal.
          this.rollCross.crossVectors(this.normal, this.profileNormal);
          let angle = Math.atan2(this.tangent.dot(this.rollCross), this.normal.dot(this.profileNormal));
          const previous = this.profileAngles.get(u) ?? angle;
          angle += Math.round((previous - angle) / (Math.PI * 2)) * Math.PI * 2;
          this.profileAngles.set(u, angle);
          this.normal.applyAxisAngle(this.tangent, angle * profile);
        } else this.normal.lerp(this.profileNormal, profile).normalize();
      }
    }
    this.side.crossVectors(this.normal, this.tangent).normalize();
  }

  mouth() { return { position: this.mouthPoint, direction: this.mouthDirection }; }
  jawOpen(reduced: boolean) {
    if (reduced) return 0.18;
    const phase = this.time % 7.5;
    const ease = (a: number, b: number) => THREE.MathUtils.smoothstep(phase, a, b);
    return 0.18 + 0.48 * ease(1.2, 1.8) * (1 - ease(3, 3.6));
  }
  dispose() { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.actor); }
}
