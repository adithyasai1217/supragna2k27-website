/** Full fidelity is mandatory on every device. Never reduce assets, DPR or effects. */
export type GraphicsTier = 'high' | 'balanced' | 'low';
export interface GraphicsHints { memoryGB?: number; cores?: number; coarse?: boolean; saveData?: boolean; network?: string; maxTextureSize?: number; software?: boolean; available?: boolean }
const full = { fps: 60, maxDpr: Infinity, particles: 1 } as const;
export const GRAPHICS = { high: full, balanced: full, low: full };
export function initialGraphics(_h: GraphicsHints): GraphicsTier { void _h; return 'high'; }
export class GraphicsGovernor {
 readonly assetTier: GraphicsTier = 'high';
 readonly tier: GraphicsTier = 'high';
 constructor(_tier: GraphicsTier) { void _tier; }
 observe(_interval: number, _cost: number, _now: number) { void _interval; void _cost; void _now; return false; }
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
const current = new GraphicsGovernor('high');
export function graphics() { return current; }
// Renderer construction handles unavailable WebGL; avoid creating a redundant probe context.
export function graphicsAvailable() { return true; }
export function particleBudget() { return 1; }
