import type { Pt } from './draw';

export const aboutBodyWidth = (viewport: number) => Math.max(66, Math.min(144, viewport * 0.105));

export function aboutLeadIn(anchor: Pt, length: number, height: number, width: number, horizontal = false): Pt[] {
  if (!horizontal) return [
    { x: anchor.x + width * 4, y: anchor.y - length - height * 0.6 },
    { x: anchor.x + width * 4, y: anchor.y - width * 5 },
    { x: anchor.x + width * 0.4, y: anchor.y - width * 2 },
  ];
  return [
    { x: anchor.x + length + height * 0.3, y: anchor.y - width },
    { x: anchor.x + length * 0.7, y: anchor.y - width * 0.6 },
    { x: anchor.x + length * 0.3, y: anchor.y - width * 0.2 },
  ];
}

export function aboutSchoolEntry(previous: Pt, school: Pt, titleTop: number, width: number, viewport: number): Pt[] {
  const leadY = Math.max(previous.y + width * 0.8, titleTop - width * 3);
  return [
    { x: viewport + width * 3, y: leadY },
    { x: viewport + width * 3, y: Math.max(leadY + width, school.y - width) },
    { x: school.x + width * 2, y: school.y },
  ];
}
