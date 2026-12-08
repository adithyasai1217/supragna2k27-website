import { Vector3, Quaternion } from 'three';
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const turnRadius = (u: number, width: number) => width * (2.75 + .75 * smooth(.05, .18, u) + 2 * smooth(.65, .8, u));
type Point = { x: number; y: number; z: number };
/** Build the body back from its head with rigid spacing and anatomical turning radii. */
export function boundedSpine(points: readonly Point[], length: number, width: number, memory?: Vector3[], blend = 1): Vector3[] {
  if (points.length < 2) return points.map(point => new Vector3(point.x, point.y, point.z));
  const last = points.length - 1, step = length / last;
  const cursor = new Vector3().copy(points[last]);
  // Average neighbouring route headings before posing the skeleton. A short
  // Catmull-Rom segment must not steer the skull on its own at a waypoint.
  const headings = Array.from({ length: last }, (_, i) => new Vector3().subVectors(points[last - i - 1], points[last - i]).normalize());
  const filtered = headings.map((_, i) => {
    const heading = new Vector3();
    for (let offset = -6; offset <= 6; offset++) {
      if (i + offset < 0 || i + offset >= last) continue;
      const sample = headings[i + offset];
      heading.addScaledVector(sample, Math.exp(-offset * offset / 18));
    }
    return heading.lengthSq() > 1e-10 ? heading.normalize() : headings[i].clone();
  });
  const direction = filtered[0].clone();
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
    desired.copy(filtered[i - 1]);
    if (desired.lengthSq() > 1e-10) {
      desired.normalize();
      follow(desired, i - 1);
      // The thick neck turns broadly; the slender tail can curl more freely.
      const u = 1 - i / last;
      const radius = turnRadius(u, width);
      const angle = Math.acos(Math.max(-1, Math.min(1, direction.dot(desired))));
      const limit = step / radius;
      if (angle > 1e-7) {
        axis.crossVectors(direction, desired);
        if (axis.lengthSq() < 1e-10) axis.set(0, 0, 1).cross(direction);
        if (axis.lengthSq() < 1e-10) axis.set(0, 1, 0).cross(direction);
        direction.applyAxisAngle(axis.normalize(), limit * Math.tanh(angle / limit)).normalize();
      } else direction.copy(desired);
    }
    if (memory) (memory[i - 1] ??= new Vector3()).copy(direction);
    cursor.addScaledVector(direction, step);
    out.push(cursor.clone());
  }
  return out.reverse();
}
