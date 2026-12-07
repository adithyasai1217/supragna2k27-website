import type { Pt } from './draw';

// Dense polyline through control points (centripetal-ish Catmull-Rom), with arc-length lookup.
export class Path {
  pts: Pt[] = [];
  acc: number[] = [];
  length = 0;

  constructor(ctrl: Pt[], perSeg = 24) {
    if (ctrl.length < 2) return;
    const c = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
    for (let i = 1; i < c.length - 2; i++) {
      const [p0, p1, p2, p3] = [c[i - 1], c[i], c[i + 1], c[i + 2]];
      for (let k = 0; k < perSeg; k++) {
        const t = k / perSeg, t2 = t * t, t3 = t2 * t;
        this.pts.push({
          x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    this.pts.push(ctrl[ctrl.length - 1]);
    let L = 0;
    this.acc = this.pts.map((p, i) => (i ? (L += Math.hypot(p.x - this.pts[i - 1].x, p.y - this.pts[i - 1].y)) : 0));
    this.length = L;
  }

  at(s: number): Pt {
    const a = this.acc, n = a.length;
    if (n === 0) return { x: 0, y: 0 };
    if (s <= 0 || s >= this.length) {
      const start = s <= 0;
      const p = this.pts[start ? 0 : n - 1], q = this.pts[start ? 1 : n - 2] ?? p;
      const dx = start ? q.x - p.x : p.x - q.x;
      const dy = start ? q.y - p.y : p.y - q.y;
      const length = Math.hypot(dx, dy) || 1, distance = start ? s : s - this.length;
      return { x: p.x + dx / length * distance, y: p.y + dy / length * distance };
    }
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] < s) lo = m; else hi = m; }
    const u = (s - a[lo]) / (a[hi] - a[lo] || 1);
    return { x: this.pts[lo].x + (this.pts[hi].x - this.pts[lo].x) * u, y: this.pts[lo].y + (this.pts[hi].y - this.pts[lo].y) * u };
  }

  /** Spine from s0 (tail) to s1 (head), evenly spaced. Off-path parts extend straight. */
  spine(s0: number, s1: number, step: number): Pt[] {
    const out: Pt[] = [];
    const count = Math.max(8, Math.ceil((s1 - s0) / step));
    for (let i = 0; i <= count; i++) out.push(this.at(s0 + ((s1 - s0) * i) / count));
    return out;
  }

  /** Round corners in route space so the same bend travels from head to tail. */
  glide(s0: number, s1: number, step: number, radius: number): Pt[] {
    const count = Math.max(8, Math.ceil((s1 - s0) / step));
    return Array.from({ length: count + 1 }, (_, i) => {
      const distance = s0 + (s1 - s0) * i / count;
      const near = this.at(distance - radius * 0.5);
      const far = this.at(distance + radius * 0.5);
      const before = this.at(distance - radius);
      const after = this.at(distance + radius);
      const center = this.at(distance);
      return {
        x: (before.x + 4 * near.x + 6 * center.x + 4 * far.x + after.x) / 16,
        y: (before.y + 4 * near.y + 6 * center.y + 4 * far.y + after.y) / 16,
      };
    });
  }
}

/** Arc length at control point i (each segment holds `perSeg` samples). */
export const ctrlLength = (path: Path, i: number, perSeg = 24) => path.acc[Math.min(i * perSeg, path.acc.length - 1)] ?? 0;

/** Preserve a little follow-through without letting the pose lag a viewport behind. */
export function followScroll(current: number, target: number, dt: number, width: number) {
  if (!Number.isFinite(current)) return target;
  const limit = width * 0.45;
  const remaining = (current - target) * Math.exp(-dt * 11);
  return target + Math.max(-limit, Math.min(limit, remaining));
}
