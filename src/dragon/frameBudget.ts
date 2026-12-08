/** Decorative rendering budget; native scrolling and DOM text keep device resolution. */
export class FrameBudget {
  private next = 0;
  private previous = 0;
  private slow = 0;
  private samples = 0;
  private settled = 0;
  ratio = 1.25;
  take(now: number, phone: boolean) {
    if (!phone) return true;
    if (now + 0.1 < this.next) return false;
    const interval = 1000 / 60;
    // Retain the fractional phase on 90/120/144 Hz screens.
    this.next = this.next ? this.next + (Math.floor(Math.max(0, now - this.next) / interval) + 1) * interval : now + interval;
    if (this.previous && now - this.previous < 2500) {
      this.samples++;
      if (now - this.previous > 28) this.slow++;
      if (this.samples >= 90 && now - this.settled > 4000) {
        if (this.slow / this.samples > 0.25) this.ratio = 1;
        this.samples = this.slow = 0;
        this.settled = now;
      }
    }
    this.previous = now;
    return true;
  }
  reset() { this.next = this.previous = 0; }
}
