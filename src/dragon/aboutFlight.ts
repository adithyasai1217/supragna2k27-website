import type { Pt } from './draw';

export const aboutBodyWidth = (viewport: number) => Math.max(28, Math.min(62, viewport * 0.046));

export function aboutLeadIn(anchor: Pt, length: number, height: number, width: number): Pt[] {
  return [
    { x: anchor.x, y: anchor.y - length - height * 0.6 },
    { x: anchor.x - width * 0.25, y: anchor.y - length * 0.7 },
    { x: anchor.x + width * 0.25, y: anchor.y - length * 0.3 },
  ];
}

export function aboutSchoolEntry(previous: Pt, school: Pt, titleTop: number, width: number): Pt[] {
  const leadY = Math.max(previous.y + width * 0.8, titleTop - width * 3);
  return [
    { x: previous.x, y: leadY },
    { x: -width * 2, y: leadY + width * 0.4 },
    { x: -width * 2, y: Math.max(leadY + width, school.y - width * 1.5) },
  ];
}
