import type { Pt } from './draw';
import type { Path } from './path';

/** Regular spacing keeps a long catalogue approach from folding the first short turn. */
export function circleApproach(from: Pt, to: Pt, width: number): Pt[] {
  const count = Math.min(128, Math.max(1, Math.ceil((to.y - from.y) / Math.max(64, width * 0.75))));
  return Array.from({ length: count - 1 }, (_, i) => {
    const t = (i + 1) / count;
    return { x: to.x + (from.x - to.x) * (1 - t) ** 3, y: from.y + (to.y - from.y) * t };
  });
}

/** Keep the endpoints on the badges, with room to turn between vertical rows. */
export function circleBridge(from: Pt, to: Pt): Pt[] {
  const gap = to.y - from.y;
  if (gap <= 0) return [];
  return [{ x: from.x, y: from.y + gap * 0.22 }, { x: to.x, y: to.y - gap * 0.22 }];
}

/** After Law, leave the row on the right before descending toward the committee. */
export function circleExit(from: Pt, to: Pt, viewport: number, width: number): Pt[] {
  const gap = Math.max(0, to.y - from.y);
  const outside = Math.max(viewport + width * 3, from.x + width * 2);
  const turnY = from.y + gap * 0.55;
  return [
    { x: outside, y: from.y + Math.min(width * 0.5, gap * 0.1) },
    { x: outside, y: turnY },
    { x: to.x + width * 1.5, y: Math.max(turnY, to.y - width) },
  ];
}

/** Round the body without rounding the head away from its actual waypoint. */
export function circleSpine(path: Path, head: number, length: number, width: number, strength = 1): Pt[] {
  const spine = path.glide(head - length, head, width * 0.24, width * 2.5);
  const exact = path.at(head), rounded = spine[spine.length - 1];
  const dx = exact.x - rounded.x, dy = exact.y - rounded.y;
  return spine.map((point, i) => {
    const influence = strength * (i / (spine.length - 1)) ** 3;
    return { x: point.x + dx * influence, y: point.y + dy * influence };
  });
}
