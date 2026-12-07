import type { Pt } from './draw';

export const aboutBodyWidth = (viewport: number) => Math.max(66, Math.min(144, viewport * 0.105));

export const aboutCommitteeLane = (viewport: number, width: number, contentLeft: number) => viewport > 900 ? contentLeft + width : width * 0.55;

/** Leave room for the head on the inside of the turn and the mane outside it. */
export function aboutSchoolExitLane(schoolX: number, lane: number, width: number) {
  return Math.min(lane, width * 2.05, schoolX + width * 0.18);
}

export function aboutSchoolExit(school: Pt, committee: Pt): Pt[] {
  const gap = Math.max(0, committee.y - school.y);
  return [
    { x: school.x * 0.43 + committee.x * 0.57, y: school.y + gap * 0.26 },
    { x: committee.x, y: school.y + gap * 0.67 },
  ];
}

/** Keep the last waypoint reachable at the real scroll limit, even with a short footer. */
export function aboutScrollStops(stops: number[], maxScroll: number): number[] {
  const last = stops.length - 1;
  if (last < 1) return stops;
  const gap = Math.min(70, maxScroll / last);
  return stops.map((stop, i) => i === last ? maxScroll : Math.min(stop, maxScroll - (last - i) * gap));
}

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
