import { Quaternion, Vector3 } from 'three';
/** Smooth facing direction only. The caller retains the exact route position. */
export function routeDirection(previous: Vector3, target: Vector3, dt: number, reduced: boolean, output: Vector3) {
  if (reduced || dt <= 0 || previous.lengthSq() < .5) return output.copy(target);
  const rotation = new Quaternion().setFromUnitVectors(previous, target);
  const angle = previous.angleTo(target);
  const blend = 1 - Math.exp(-dt * 12);
  const amount = angle > 1e-8 ? Math.min(blend, dt * 3 / angle) : 1;
  const partial = new Quaternion().identity().slerp(rotation, amount);
  return output.copy(previous).applyQuaternion(partial).normalize();
}
