import type { Pt } from './draw';

/** A horizontal school row needs a through-path, not the hero's turn-back entrance. */
export function schoolRowPath(anchors: Pt[], width: number, height: number) {
  const first = anchors[0], last = anchors[anchors.length - 1];
  if (!first || !last) return { points: [] as Pt[], anchorIndices: [] as number[] };
  return {
    points: [
      { x: first.x - width * 0.8, y: first.y },
      { x: first.x - width * 0.4, y: first.y },
      ...anchors,
      { x: last.x + width * 0.35, y: last.y + height * 0.1 },
      { x: last.x + width * 0.8, y: last.y + height * 0.5 },
      { x: last.x + width * 0.9, y: last.y + height * 1.4 },
    ],
    anchorIndices: anchors.map((_, i) => i + 2),
  };
}
