export type GraphicsTier = 'high' | 'balanced' | 'low';
export interface GraphicsHints { memoryGB?: number; cores?: number; coarse?: boolean; saveData?: boolean; network?: string; maxTextureSize?: number; software?: boolean; available?: boolean }
export const GRAPHICS = {
  high: { fps: 60, maxDpr: 1.75, particles: 1 },
  balanced: { fps: 60, maxDpr: 1.25, particles: 1 },
  low: { fps: 30, maxDpr: 1, particles: 0.6 },
} as const;
/** No viewport-width classification and no persistence or telemetry. Missing hints stay conservative. */
export function initialGraphics(h: GraphicsHints): GraphicsTier {
  if (h.available === false || h.software || h.saveData || /(^|-)2g$/.test(h.network ?? '') || (h.memoryGB !== undefined && h.memoryGB <= 4) || (h.cores !== undefined && h.cores <= 4) || (h.maxTextureSize !== undefined && h.maxTextureSize < 8192)) return 'low';
  if (!h.coarse && (h.maxTextureSize ?? 0) >= 8192 && ((h.memoryGB ?? 0) >= 8 || (h.cores ?? 0) >= 8)) return 'high';
  return 'balanced';
}
/** Session-local, one-way hysteresis: at most two reductions, never a download/quality oscillation. */
export class GraphicsGovernor {
  readonly assetTier: GraphicsTier;
  tier: GraphicsTier;
  private since = -1;
  private samples = 0;
  private slow = 0;
  constructor(tier: GraphicsTier) { this.assetTier = this.tier = tier; }
  observe(interval: number, submissionMs: number, now: number) {
    if (this.since < 0) this.since = now;
    if (interval <= 0 || interval > 1000 || now - this.since < 2000) return false;
    this.samples++;
    if (interval > 28 || submissionMs > 20) this.slow++;
    if (this.samples < 60 || now - this.since < 8000 || this.tier === 'low') return false;
    const lower = this.slow / this.samples > 0.35;
    this.samples = this.slow = 0; this.since = now;
    if (lower) this.tier = this.tier === 'high' ? 'balanced' : 'low';
    return lower;
  }
}
export class GraphicsCadence {
  private next = 0;
  take(now: number, fps: number) {
    if (now + 0.1 < this.next) return false;
    const interval = 1000 / fps;
    this.next = this.next ? this.next + (Math.floor(Math.max(0, now - this.next) / interval) + 1) * interval : now + interval;
    return true;
  }
  reset() { this.next = 0; }
}
let current: GraphicsGovernor | undefined;
let hints: GraphicsHints | undefined;
function deviceHints(): GraphicsHints {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  const result: GraphicsHints = { memoryGB: nav.deviceMemory, cores: nav.hardwareConcurrency, coarse: matchMedia('(pointer: coarse)').matches, saveData: nav.connection?.saveData, network: nav.connection?.effectiveType };
  const canvas = document.createElement('canvas');
  try {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false });
    result.available = !!gl;
    if (gl) {
      result.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      result.software = /swiftshader|llvmpipe|software|microsoft basic/i.test(debug ? String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)) : '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { result.available = false; }
  return result;
}
export function graphics() {
  if (!current) { hints = deviceHints(); current = new GraphicsGovernor(initialGraphics(hints)); }
  return current;
}
export function graphicsAvailable() { graphics(); return hints?.available !== false; }
export function particleBudget() { return GRAPHICS[current?.tier ?? 'high'].particles; }
