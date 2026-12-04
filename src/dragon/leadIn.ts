import type { Pt } from './draw';

/** Keep the first turn wide enough for the body, even when it extends past a phone's edge. */
export function dragonLeadIn(width: number, height: number, bodyWidth: number, anchor: Pt): Pt[] {
  const turnX = Math.max(width * 0.98, anchor.x + bodyWidth * 3.2);
  return [
    { x: -0.25 * width, y: 1.15 * height },
    { x: 0.12 * width, y: 0.92 * height },
    { x: 0.42 * width, y: 1.02 * height },
    { x: turnX, y: anchor.y + Math.max(height * 0.28, bodyWidth * 4) },
    { x: turnX, y: anchor.y },
  ];
}
