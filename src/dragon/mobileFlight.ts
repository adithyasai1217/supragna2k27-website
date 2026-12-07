/** Phone layouts need room to read the silhouette and its travelling body wave. */
export const mobileBodyWidth = (viewport: number) => Math.max(40, Math.min(60, viewport * 0.12));
export const mobileTransitionWidth = (viewport: number) => Math.max(28, Math.min(52, viewport * 0.08));

/** A continuous lane in document space: reversing scroll retraces the same broad S. */
export function mobileFlightLane(documentY: number, viewport: number, height: number) {
  const wavelength = Math.max(1000, height * 1.45);
  return viewport * (0.57 + 0.24 * Math.sin(documentY / wavelength * Math.PI * 2));
}

/** A stalled shader/texture upload must not skip the visible crossing on a phone. */
export const mobileFlightStep = (milliseconds: number) => Math.max(0, Math.min(50, milliseconds));
