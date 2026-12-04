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

/** Leave the hero toward the left before descending, away from the body returning up the right. */
export function heroDeparture(height: number, bodyWidth: number, from: Pt, to: Pt): Pt[] {
  const roomForVisibleTurn = from.x >= bodyWidth * 6.5 && height >= bodyWidth * 10;
  const laneX = roomForVisibleTurn ? bodyWidth * 1.5 : -bodyWidth * 3;
  const gap = Math.max(0, to.y - from.y);
  const turnHeight = Math.min(gap * 0.3, Math.max(height * 0.3, bodyWidth * 4));
  return [
    { x: Math.min(from.x - bodyWidth * 3, laneX + bodyWidth * 2), y: from.y + turnHeight * 0.05 },
    { x: laneX, y: from.y + turnHeight },
    { x: laneX, y: to.y - turnHeight },
  ];
}
