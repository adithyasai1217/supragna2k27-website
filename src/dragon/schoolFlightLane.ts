import type { Pt } from './draw';

/** Keep the wide rig between alternating school cards as it descends. */
export function schoolFlightLane(anchor: Pt, viewport: number): Pt {
  const center = viewport * 0.5;
  const offset = Math.max(-112, Math.min(112, (anchor.x - center) * 0.24));
  return {
    x: viewport <= 760 ? viewport * 0.82 : center + offset,
    y: anchor.y,
  };
}
