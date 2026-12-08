/** Delayed effort follows travel without making the rig jump when scrolling starts or stops. */
export class Locomotion {
  effort = 0;
  tail = 0;
  clock = 0;
  update(speed: number, dt: number, reduced: boolean) {
    if (reduced) return;
    const seconds = Math.max(0, Math.min(.1, dt));
    const target = Math.tanh(Math.max(0, Number.isFinite(speed) ? speed : 0) / 5);
    this.effort += (target - this.effort) * (1 - Math.exp(-seconds * (target > this.effort ? 5 : 2.4)));
    this.tail += (this.effort - this.tail) * (1 - Math.exp(-seconds * 2.2));
    this.clock += seconds * Math.PI * 2 / (5.8 - this.effort * 2.6);
  }
  strength(u: number) { return .38 + .62 * (this.effort * u + this.tail * (1 - u)); }
}
/** Slow recovery and a quicker power stroke, with the opposite paws slightly out of phase. */
export function livingStroke(phase: number, toe: boolean) {
  const warped = phase + .24 * Math.sin(phase - .5);
  return toe ? (.5 - .5 * Math.cos(warped)) ** 1.6 : Math.sin(warped) + .12 * Math.sin(warped * 2 - .65);
}
