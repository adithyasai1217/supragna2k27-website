/** Preserve the established long website silhouette at a constant length. */
export const scrollBodyLength = (width: number) => width * 15.89386;
/** Gentle full-body swimming cycle, independent of scroll speed. */
export const SCROLL_SWIM_PERIOD = 4.2;
type Point3 = { x: number; y: number; z: number };
/** Follow bends at fixed distances behind the head, extending the tail when smoothing shortens a turn. */
export function fixedLengthSpine(points: readonly Point3[], length: number, count = 129): Point3[] {
  if (points.length < 2 || !(length > 0)) return points.map(point => ({ ...point }));
  const distances = [0];
  for (let i = points.length - 1; i > 0; i--) {
    distances.push(distances.at(-1)! + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z));
  }
  const total = distances.at(-1)!;
  let segment = 0;
  const reversed: Point3[] = [];
  for (let i = 0; i < count; i++) {
    const distance = length * i / (count - 1);
    while (segment < points.length - 2 && distances[segment + 1] < distance) segment++;
    const a = points[points.length - 1 - segment], b = points[points.length - 2 - segment];
    const span = distances[segment + 1] - distances[segment];
    if (distance > total && span < 1e-8) {
      // Repeated tail samples can appear after a route rebuild; use the first nonzero tangent.
      const first = points.find(point => Math.hypot(point.x - points[0].x, point.y - points[0].y, point.z - points[0].z) > 1e-8);
      const direction = first ? { x: points[0].x - first.x, y: points[0].y - first.y, z: points[0].z - first.z } : { x: -1, y: 0, z: 0 };
      const norm = Math.hypot(direction.x, direction.y, direction.z);
      reversed.push({ x: points[0].x + direction.x / norm * (distance - total), y: points[0].y + direction.y / norm * (distance - total), z: points[0].z + direction.z / norm * (distance - total) });
    } else {
      const t = span > 1e-8 ? (distance - distances[segment]) / span : 0;
      reversed.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  return reversed.reverse();
}

