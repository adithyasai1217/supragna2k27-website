/** Move one route segment at a time: settle at each anchor before departing for the next. */
export function waypointDistance(scroll: number, stops: readonly number[], distances: readonly number[], routeLength: number, settle?: readonly boolean[]) {
  if (!stops.length || stops.length !== distances.length) return 0;
  if (scroll <= stops[0]) return distances[0];
  for (let i = 1; i < stops.length; i++) {
    if (scroll <= stops[i]) {
      const t = Math.max(0, Math.min(1, (scroll - stops[i - 1]) / Math.max(1, stops[i] - stops[i - 1])));
      if (settle) {
        const secant = (j: number) => (distances[j + 1] - distances[j]) / Math.max(1, stops[j + 1] - stops[j]);
        const slope = (j: number) => {
          if (settle[j]) return 0;
          if (j === 0) return secant(0);
          if (j === stops.length - 1) return secant(j - 1);
          const before = secant(j - 1), after = secant(j);
          if (before <= 0 || after <= 0) return 0;
          const left = stops[j] - stops[j - 1], right = stops[j + 1] - stops[j];
          const a = 2 * right + left, b = right + 2 * left;
          return (a + b) / (a / before + b / after);
        };
        const span = stops[i] - stops[i - 1], t2 = t * t, t3 = t2 * t;
        return (2*t3-3*t2+1)*distances[i-1] + (t3-2*t2+t)*span*slope(i-1)
          + (-2*t3+3*t2)*distances[i] + (t3-t2)*span*slope(i);
      }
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
