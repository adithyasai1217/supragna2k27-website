/** Move one route segment at a time: settle at each anchor before departing for the next. */
export function waypointDistance(scroll: number, stops: readonly number[], distances: readonly number[], routeLength: number) {
  if (!stops.length || stops.length !== distances.length) return 0;
  if (scroll <= stops[0]) return distances[0];
  for (let i = 1; i < stops.length; i++) {
    if (scroll <= stops[i]) {
      const t = Math.max(0, Math.min(1, (scroll - stops[i - 1]) / Math.max(1, stops[i] - stops[i - 1])));
      // Zero velocity and acceleration at the anchors; reversible with scrolling.
      const progress = t * t * t * (t * (t * 6 - 15) + 10);
      return distances[i - 1] + (distances[i] - distances[i - 1]) * progress;
    }
  }
  const last = stops.length - 1;
  return Math.min(routeLength, distances[last] + (scroll - stops[last]) * 1.2);
}

/** 150 ms response time: ease toward the scroll position without snapping or overshooting. */
export function easeScrollTravel(current: number, target: number, dt: number, reduced = false) {
  if (reduced || !Number.isFinite(current)) return target;
  if (!(dt > 0)) return current;
  const remaining = (current - target) * Math.exp(-dt / .15);
  return Math.abs(remaining) < .01 ? target : target + remaining;
}
