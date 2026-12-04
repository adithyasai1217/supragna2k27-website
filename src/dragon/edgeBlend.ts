/** Ease the existing edge correction in at the hero/About boundary. */
export function edgeBlend(scrollY: number, viewportHeight: number) {
  const u = Math.max(0, Math.min(1,
    (scrollY - viewportHeight * 0.5) / Math.max(120, viewportHeight * 0.2)));
  return u * u * (3 - 2 * u);
}
