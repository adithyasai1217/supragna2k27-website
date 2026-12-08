import { particleBudget } from './graphicsQuality';
import type { Mouth } from './draw';

// Fire breath: inhale pulls smoke into the mouth while the throat glows, exhale is a fire jet, then smoke drifts.
type P = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; grow: number; kind: 0 | 1 | 2 };

function sprite(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return c;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([o, col]) => r.addColorStop(o, col));
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
}

let SPR: HTMLCanvasElement[] | null = null;
const sprites = () => (SPR ??= [
  sprite([[0, 'rgba(255,255,235,1)'], [0.25, 'rgba(255,220,120,0.9)'], [0.6, 'rgba(255,120,20,0.35)'], [1, 'rgba(255,60,0,0)']]),
  sprite([[0, 'rgba(255,150,40,0.9)'], [0.4, 'rgba(230,60,10,0.5)'], [1, 'rgba(120,10,0,0)']]),
  sprite([[0, 'rgba(95,82,78,0.4)'], [0.5, 'rgba(60,50,48,0.18)'], [1, 'rgba(30,24,24,0)']]),
]);

export const PERIOD = 7.5;

export class Breath {
  ps: P[] = [];
  glow = 0;
  /** mode 'cycle' breathes on a timer; 'fire' blasts continuously (transition sweep). */
  /** `jaw` (0..1, from the 3D rig) drives the breath when given: inhale as the jaw opens, fire while it is wide. */
  private lastJaw = 0;
  private since = 99;
  update(dt: number, t: number, m: Mouth | null, W: number, mode: 'cycle' | 'fire' | 'off' = 'cycle', jaw?: number) {
    for (const p of this.ps) {
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind < 2) { p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) - W * 3 * dt; }
      else { p.vy -= W * 0.8 * dt; p.vx *= 1 - dt * 0.6; }
      p.size += p.grow * dt;
    }
    this.ps = this.ps.filter(p => p.age < p.life);
    if (!m || mode === 'off') { this.glow *= 0.9; return; }
    let ph = mode === 'fire' ? 2 : t % PERIOD;
    if (jaw !== undefined && mode === 'cycle') {
      const opening = jaw > this.lastJaw + 0.002;
      this.since = jaw > 0.45 ? 0 : this.since + dt;
      ph = jaw > 0.45 ? 2 : opening && jaw > 0.08 ? 1 : this.since < 1.2 ? 3.5 : 5;
      this.lastJaw = jaw;
    }
    const cos = Math.cos(m.dir), sin = Math.sin(m.dir);
    const rnd = Math.random;
    if (ph < 1.7) {
      // inhale: smoke wisps drawn toward the mouth, throat starts to glow
      this.glow = Math.min(1, ph / 1.7) * 0.8;
      if (rnd() < dt * 26 * particleBudget()) {
        const a = m.dir + (rnd() - 0.5) * 1.4, d = W * (3 + rnd() * 3);
        const x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d;
        const life = 0.7 + rnd() * 0.4;
        this.ps.push({ x, y, vx: (m.x - x) / life, vy: (m.y - y) / life, age: 0, life, size: W * (0.9 + rnd() * 0.6), grow: -W * 0.9, kind: 2 });
      }
    } else if (ph < 3.1) {
      // exhale: fire jet
      this.glow = 1;
      const n = Math.round(dt * (W > 34 ? 220 : 130) * (mode === 'fire' ? 1 : particleBudget()));
      for (let i = 0; i < n; i++) {
        const sp = W * (12 + rnd() * 8) * (mode === 'fire' ? 2.6 : 1), a = (rnd() - 0.5) * 0.32;
        const vx = sp * (cos * Math.cos(a) - sin * Math.sin(a)), vy = sp * (sin * Math.cos(a) + cos * Math.sin(a));
        this.ps.push({ x: m.x, y: m.y, vx, vy, age: 0, life: 0.45 + rnd() * 0.45, size: W * 0.35, grow: W * (2.2 + rnd() * 1.6), kind: rnd() < 0.55 ? 0 : 1 });
        if (rnd() < 0.04) this.ps.push({ x: m.x + vx * 0.06, y: m.y + vy * 0.06, vx: vx * 0.4, vy: vy * 0.4, age: 0, life: 1.3, size: W * 0.6, grow: W * 1.5, kind: 2 });
      }
    } else if (ph < 4.4) {
      // after-smoke curling out of mouth and nostrils
      this.glow *= 0.94;
      if (rnd() < dt * 6) this.ps.push({ x: m.x + cos * W, y: m.y + sin * W, vx: cos * W * 3.5, vy: sin * W * 3.5 - W * 1.5, age: 0, life: 1.4, size: W * 0.35, grow: W * 0.9, kind: 2 });
    } else this.glow *= 0.94;
  }

  draw(ctx: CanvasRenderingContext2D, m: Mouth | null, W: number) {
    const [hot, warm, smoke] = sprites();
    ctx.save();
    for (const p of this.ps) {
      if (p.kind !== 2) continue;
      const a = Math.sin((p.age / p.life) * Math.PI);
      ctx.globalAlpha = a * 0.6;
      ctx.drawImage(smoke, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      if (p.kind === 2) continue;
      const u = p.age / p.life;
      ctx.globalAlpha = (1 - u) * (u < 0.1 ? u * 10 : 1);
      ctx.drawImage(u < 0.35 && p.kind === 0 ? hot : warm, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
    }
    if (m && this.glow > 0.02) {
      ctx.globalAlpha = this.glow * 0.8;
      const r = W * 1.6;
      ctx.drawImage(warm, m.x - r, m.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
}
