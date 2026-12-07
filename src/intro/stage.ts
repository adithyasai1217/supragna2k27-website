/** Screen projection of the original flat Three.js intro layers. No dragon is drawn here. */
export function introLayout(width: number, height: number, time: number, out: number, reduced = false) {
  const ease = 1 - (1 - (reduced ? 1 : Math.min(1, time / 1.8))) ** 3;
  const radius = Math.min(width * 0.34, height * 0.27, 280) * (1 + out * out * 5);
  const x = width / 2;
  const y = height * 0.36 + (1 - ease) * height * 0.35;
  const originalGateWidth = width > height ? Math.min(width * 0.72, height * 1.3) : width * 1.04;
  const gateWidth = originalGateWidth * (1 + out ** 2.2 * 9);
  const anchorY = height * 0.11 + originalGateWidth * 1.3 * 0.42;
  return { x, y, radius, gateX: x - gateWidth / 2, gateY: anchorY - gateWidth * 1.3 * 0.42,
    gateWidth, gateHeight: gateWidth * 1.3,
    gateOpacity: Math.min(1, Math.max(0, (time - 0.3))) * (1 - out) };
}

function texture(stops: [number, string][]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const gradient = context.createRadialGradient(205, 190, 20, 256, 256, 256);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient; context.fillRect(0, 0, 512, 512);
  return canvas;
}

/** The original perspective compensation cancels depth for every flat, unrotated layer.
 * Drawing that exact screen projection avoids importing/compiling Three.js before entry. */
export function createIntroStage(canvas: HTMLCanvasElement, requestDraw: () => void) {
  const context = canvas.getContext('2d', { alpha: true });
  const sun = texture([[0, '#e2392f'], [0.45, '#b3121f'], [1, '#6d0b12']]);
  const glow = texture([[0, 'rgba(194,22,31,0.55)'], [0.5, 'rgba(194,22,31,0.18)'], [1, 'rgba(194,22,31,0)']]);
  if (!context || !sun || !glow) return null;
  const gate = new Image();
  gate.onload = requestDraw;
  gate.src = `${import.meta.env.BASE_URL}images/intro/torii.webp`;
  let previousWidth = 0, previousHeight = 0, previousRatio = 0;
  return {
    draw(time: number, out: number, reduced: boolean) {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      if (width !== previousWidth || height !== previousHeight || ratio !== previousRatio) {
        canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
        previousWidth = width; previousHeight = height; previousRatio = ratio;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const p = introLayout(width, height, time, out, reduced);
      context.save();
      context.globalCompositeOperation = 'lighter';
      context.drawImage(glow, p.x - p.radius * 2, p.y - p.radius * 2, p.radius * 4, p.radius * 4);
      context.restore();
      context.save(); context.beginPath(); context.arc(p.x, p.y, p.radius, 0, Math.PI * 2); context.clip();
      context.drawImage(sun, p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2); context.restore();
      if (gate.complete && gate.naturalWidth) {
        context.save(); context.globalAlpha = p.gateOpacity;
        context.drawImage(gate, p.gateX, p.gateY, p.gateWidth, p.gateHeight); context.restore();
      }
    },
    dispose() { gate.onload = null; },
  };
}
