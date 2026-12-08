import { Vector3, Quaternion } from 'three';
type Point = { x: number; y: number; z: number };
/** Build the body back from its head with rigid spacing and anatomical turning radii. */
export function boundedSpine(points: readonly Point[], length: number, width: number, memory?: Vector3[], blend = 1): Vector3[] {
  if (points.length < 2) return points.map(point => new Vector3(point.x, point.y, point.z));
  const last = points.length - 1, step = length / last;
  const cursor = new Vector3().copy(points[last]);
  const direction = new Vector3().subVectors(points[last - 1], cursor).normalize();
  if (direction.lengthSq() < .5) direction.set(-1, 0, 0);
  const desired = new Vector3(), axis = new Vector3();
  const rotation = new Quaternion(), partial = new Quaternion();
  const follow = (target: Vector3, index: number) => {
    const previous = memory?.[index];
    if (!previous || blend >= 1) return;
    rotation.setFromUnitVectors(previous, target);
    const trailing = 1 - index / Math.max(1, last - 1) * .55;
    const localBlend = 1 - (1 - blend) ** trailing;
    const seconds = -Math.log(1 - blend) / 8;
    const angle = 2 * Math.acos(Math.min(1, Math.abs(rotation.w)));
    const rateLimit = angle > 1e-8 ? 2.4 * trailing * seconds / angle : 1;
    partial.identity().slerp(rotation, Math.min(localBlend, rateLimit));
    target.copy(previous).applyQuaternion(partial).normalize();
  };
  follow(direction, 0);
  const out = [cursor.clone()];
  for (let i = 1; i <= last; i++) {
    // Follow the route's local heading, not a moving positional target behind
    // the reconstructed body. Chasing that target could reverse the tail abruptly.
    desired.subVectors(points[last - i], points[last - i + 1]);
    if (desired.lengthSq() > 1e-10) {
      desired.normalize();
      follow(desired, i - 1);
      // The thick neck turns broadly; the slender tail can curl more freely.
      const u = 1 - i / last;
      const radius = width * (u > .8 ? 5.5 : u < .18 ? 2.75 : 3.5);
      const angle = Math.acos(Math.max(-1, Math.min(1, direction.dot(desired))));
      const limit = step / radius;
      if (angle > limit) {
        axis.crossVectors(direction, desired);
        if (axis.lengthSq() < 1e-10) axis.set(0, 0, 1).cross(direction);
        if (axis.lengthSq() < 1e-10) axis.set(0, 1, 0).cross(direction);
        direction.applyAxisAngle(axis.normalize(), limit).normalize();
      } else direction.copy(desired);
    }
    if (memory) (memory[i - 1] ??= new Vector3()).copy(direction);
    cursor.addScaledVector(direction, step);
    out.push(cursor.clone());
  }
  return out.reverse();
}
