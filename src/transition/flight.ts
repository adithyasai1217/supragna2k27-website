import { Path } from '../dragon/path.ts';

/** Constant-speed flight, bounded by the head entering and the tail clearing the viewport. */
export function transitionFlight(width: number, height: number, body: number, clearance: number) {
  const phone = width <= 760;
  const center = height * 0.52;
  const wave = Math.min(width * 0.09, height * 0.045);
  const path = new Path([
    { x: -1.1 * width, y: 0.6 * height }, { x: -0.4 * width, y: 0.48 * height },
    { x: 0.05 * width, y: 0.62 * height }, { x: 0.45 * width, y: 0.46 * height },
    { x: 0.85 * width, y: 0.6 * height }, { x: 1.3 * width, y: 0.46 * height },
    { x: 2 * width, y: 0.56 * height },
  ].map(point => phone ? { x: point.x, y: center + (point.y / height - 0.54) / 0.08 * wave } : point), 30);
  const distanceAtX = (x: number) => {
    const i = path.pts.findIndex(p => p.x >= x);
    if (i <= 0) return 0;
    const a = path.pts[i - 1], b = path.pts[i];
    const fraction = (x - a.x) / (b.x - a.x);
    return path.acc[i - 1] + fraction * (path.acc[i] - path.acc[i - 1]);
  };
  return { path, start: distanceAtX(-clearance), end: distanceAtX(width + clearance) + body };
}
