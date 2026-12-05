import * as THREE from 'three';

export const RYU = { tail: -0.949386, neck: 0.64, width: 0.12, lengthScale: 1.2 };
export type RigPoint = { x: number; y: number; z: number };

/** Drives a real Blender armature. Detail bones keep their authored flight cycle. */
export class RyuPose {
  private mixer: THREE.AnimationMixer;
  private spine: { bone: THREE.Bone; rest: THREE.Matrix4; z: number }[] = [];
  private jaw?: THREE.Bone;
  private head?: THREE.Bone;
  private jawRotation = new THREE.Quaternion();
  private actor: THREE.Object3D;
  private roll = 0;
  private rollTarget = 0;
  private initialized = false;
  private curve = new THREE.CatmullRomCurve3();
  private scale = 1;
  private time = 0;
  private frame = new THREE.Matrix4();
  private inverse = new THREE.Matrix4();
  private tangent = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private side = new THREE.Vector3();
  private position = new THREE.Vector3();
  private offset = new THREE.Vector3();
  private mouthPoint = new THREE.Vector3();
  private mouthDirection = new THREE.Vector3();
  private mouthLocal = new THREE.Vector3();
  private forwardLocal = new THREE.Vector3();

  constructor(actor: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.actor = actor;
    actor.updateMatrixWorld(true);
    actor.traverse(node => {
      if (!(node instanceof THREE.Bone)) return;
      if (/^Spine_\d+$/.test(node.name)) {
        const rest = node.matrixWorld.clone();
        this.spine.push({ bone: node, rest, z: new THREE.Vector3().setFromMatrixPosition(rest).z });
        node.matrixAutoUpdate = false;
      } else if (node.name === 'Jaw') this.jaw = node;
      else if (node.name === 'Head') this.head = node;
    });
    this.spine.sort((a, b) => a.z - b.z);
    if (this.spine.length !== 33 || !this.head || !this.jaw) throw new Error('Ryu armature is incomplete');
    const inverseHead = this.head.matrixWorld.clone().invert();
    this.mouthLocal.set(0, 0.065, 0.94).applyMatrix4(inverseHead);
    this.forwardLocal.set(0, 0, 1).transformDirection(inverseHead);
    this.mixer = new THREE.AnimationMixer(actor);
    for (const clip of clips) this.mixer.clipAction(clip).play();
  }

  update(points: RigPoint[], width: number, dt: number, reduced: boolean, flight = false) {
    this.scale = width / RYU.width;
    if (!reduced) this.time += dt;
    this.mixer.setTime(this.time);
    // The exported lower jaw is already open. Add only a small articulation.
    if (flight && this.jaw) {
      this.jawRotation.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.065);
      this.jaw.quaternion.multiply(this.jawRotation);
    }
    this.curve.points = points.map(p => new THREE.Vector3(p.x, -p.y, p.z));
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
        const envelope = Math.sin(Math.PI * u) ** 1.4;
        const phase = u * Math.PI * 2.5 - this.time * Math.PI * 2 / 3.2;
        return point.clone().addScaledVector(lateral, Math.sin(phase) * width * 0.72 * envelope)
          .add(new THREE.Vector3(0, 0, Math.cos(phase) * width * 0.12 * envelope));
      });
      this.curve.points = animated;
    }
    this.curve.updateArcLengths();
    const direction = this.curve.getTangent(1);
    // Hysteresis prevents tiny idle waves near vertical from repeatedly flipping the bank.
    if (!this.initialized) this.rollTarget = direction.x < 0 ? Math.PI : 0;
    else if (direction.x < -0.22) this.rollTarget = Math.PI;
    else if (direction.x > 0.22) this.rollTarget = 0;
    if (!this.initialized || reduced) this.roll = this.rollTarget;
    else this.roll += (this.rollTarget - this.roll) * (1 - Math.exp(-dt * 4));
    this.initialized = true;
    this.actor.updateMatrixWorld(true);
    for (const item of this.spine) {
      const u = THREE.MathUtils.clamp((item.z - RYU.tail) / (RYU.neck - RYU.tail), 0, 1);
      this.basis(u);
      // Small radial expansion produces breathing without changing spine length.
      const breath = reduced ? 1 : 1 + 0.012 * Math.sin(this.time * Math.PI * 2 / 3.75 + u * 0.7);
      this.side.multiplyScalar(this.scale * breath);
      this.normal.multiplyScalar(this.scale * breath);
      this.tangent.multiplyScalar(this.scale);
      this.frame.makeBasis(this.side, this.normal, this.tangent);
      this.offset.set(0, 0, item.z).applyMatrix4(this.frame);
      this.frame.setPosition(this.position.clone().sub(this.offset));
      const world = this.frame.clone().multiply(item.rest);
      this.inverse.copy(item.bone.parent!.matrixWorld).invert();
      item.bone.matrix.multiplyMatrices(this.inverse, world);
      item.bone.matrixWorldNeedsUpdate = true;
      item.bone.updateMatrixWorld(true);
    }
    this.actor.updateMatrixWorld(true);
    this.basis(1);
    // Anchor fire to the animated skull, rather than an estimate along the path.
    this.mouthPoint.copy(this.mouthLocal).applyMatrix4(this.head!.matrixWorld);
    this.mouthDirection.copy(this.forwardLocal).transformDirection(this.head!.matrixWorld);
  }

  private basis(u: number) {
    this.curve.getPointAt(u, this.position);
    this.curve.getTangentAt(u, this.tangent).normalize();
    this.normal.set(-this.tangent.y, this.tangent.x, 0).normalize().applyAxisAngle(this.tangent, this.roll);
    this.side.crossVectors(this.tangent, this.normal).normalize().negate();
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
