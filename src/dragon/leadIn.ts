import type { Pt } from './draw';

/** Keep the first turn wide enough for the body, even when it extends past a phone's edge. */
export function dragonLeadIn(width: number, height: number, bodyWidth: number, anchor: Pt): Pt[] {
  const turnX = Math.max(width + bodyWidth * 0.65, anchor.x + bodyWidth * 3.2);
  const turnRoom = width > 760 && height >= 600 ? 3.2 : 3.6;
  const lowerLane = Math.max(height * 0.88, anchor.y + bodyWidth * turnRoom);
  return [
    { x: -0.25 * width, y: lowerLane + bodyWidth * 0.2 },
    { x: 0.12 * width, y: lowerLane - bodyWidth * 0.12 },
    { x: 0.5 * width, y: lowerLane + bodyWidth * 0.1 },
    { x: turnX, y: lowerLane },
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
