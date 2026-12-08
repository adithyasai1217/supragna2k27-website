// The SUPRAGNA dragon: the head is the crest's own painted dragon (public/images/dragon-head.webp, cut from
// supragna_dragon_logo.png); the body is painted procedurally in the same style along any spine (tail -> head).

export type Pt = { x: number; y: number };
export type DragonMemo = { roll: number };
export type Mouth = { x: number; y: number; dir: number; k: number };

const HEAD = typeof Image !== 'undefined' ? Object.assign(new Image(), { src: '/images/dragon-head.webp', decoding: 'async' }) : null;
// sprite geometry (px in dragon-head.webp, 720x340)
const ANCHOR = { x: 360, y: 250 };   // where the neck meets the body
const SNOUT = { x: 690, y: 205 };
const MOUTH = { x: 628, y: 248 };
const NECK_W = 96;                   // neck thickness in sprite px
const A0 = Math.atan2(SNOUT.y - ANCHOR.y, SNOUT.x - ANCHOR.x);

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const widthAt = (u: number) => 0.12 + 0.88 * smooth(0, 0.55, u) - 0.12 * smooth(0.8, 1, u);

const INK = '#1a0204';

let GRAIN: CanvasPattern | null = null;
function grain(ctx: CanvasRenderingContext2D) {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  if (!g) return 'transparent';
  const img = g.createImageData(96, 96);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    img.data[i] = v; img.data[i + 1] = v * 0.97; img.data[i + 2] = v * 0.95; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return (GRAIN = ctx.createPattern(c, 'repeat')!);
}

export function drawDragon(ctx: CanvasRenderingContext2D, spine: Pt[], W: number, t: number, look: Pt | null, memo: DragonMemo, _jaw = 0): Mouth | null {
  void look; void _jaw;
  const n = spine.length;
  if (n < 6) return null;
  const tx = new Float32Array(n), ty = new Float32Array(n), w = new Float32Array(n), f = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = spine[Math.max(0, i - 2)], b = spine[Math.min(n - 1, i + 2)];
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    tx[i] = dx / len; ty[i] = dy / len;
    w[i] = W * widthAt(i / (n - 1));
  }
  // which side the belly faces; smoothed so the body twists instead of flipping
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let k = -6; k <= 6; k++) { const j = i + k; if (j >= 0 && j < n) { s += clamp(tx[j] * 2.5, -1, 1); c++; } }
    f[i] = s / c;
    if (Math.abs(f[i]) < 0.15) f[i] = f[i] < 0 ? -0.15 : 0.15;
  }
  const off = (i: number, k: number): Pt => ({ x: spine[i].x - ty[i] * w[i] * k, y: spine[i].y + tx[i] * w[i] * k });
  const band = (a: (i: number) => number, b: (i: number) => number, i0 = 0, i1 = n - 1) => {
    ctx.beginPath();
    for (let i = i0; i <= i1; i++) { const p = off(i, a(i)); if (i === i0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
    for (let i = i1; i >= i0; i--) { const p = off(i, b(i)); ctx.lineTo(p.x, p.y); }
    ctx.closePath();
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // cast shadow and ember glow
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = W * 1.1;
  ctx.beginPath();
  for (let i = 0; i < n; i += 2) { const p = spine[i]; if (i === 0) ctx.moveTo(p.x + W * 0.25, p.y + W * 0.45); else ctx.lineTo(p.x + W * 0.25, p.y + W * 0.45); }
  ctx.stroke();

  // legs: far pair behind the body
  const legs = [0.33, 0.68];
  legs.forEach(u => leg(ctx, u, true));

  // dorsal flame fins (logo style: crimson flames with cream cores)
  const step = Math.max(2, Math.round(n / 34));
  for (let i = Math.round(n * 0.08); i < n * 0.9; i += step) {
    const s = -Math.sign(f[i]);
    const base = off(i, 0.4 * s);
    const sway = Math.sin(t * 2.6 - i * 0.22) * 0.25;
    const nx = -ty[i] * s, ny = tx[i] * s;
    const h = w[i] * (0.75 + 0.2 * Math.sin(i * 1.7));
    const tip = { x: base.x + nx * h - tx[i] * w[i] * (0.9 + sway), y: base.y + ny * h - ty[i] * w[i] * (0.9 + sway) };
    const a = { x: base.x + tx[i] * w[i] * 0.35, y: base.y + ty[i] * w[i] * 0.35 };
    const b = { x: base.x - tx[i] * w[i] * 0.35, y: base.y - ty[i] * w[i] * 0.35 };
    const c1 = { x: base.x + nx * h * 0.9 + tx[i] * w[i] * 0.1, y: base.y + ny * h * 0.9 + ty[i] * w[i] * 0.1 };
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(c1.x, c1.y, tip.x, tip.y);
    ctx.quadraticCurveTo(base.x + nx * h * 0.3, base.y + ny * h * 0.3, b.x, b.y);
    ctx.closePath();
    ctx.fillStyle = '#c0161d';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.2, W * 0.05);
    ctx.stroke();
    // cream core streak
    ctx.strokeStyle = '#f1dcc0';
    ctx.lineWidth = Math.max(1, W * 0.07);
    ctx.beginPath();
    ctx.moveTo(base.x + nx * h * 0.15, base.y + ny * h * 0.15);
    ctx.quadraticCurveTo(c1.x * 0.5 + base.x * 0.5, c1.y * 0.5 + base.y * 0.5, tip.x * 0.7 + base.x * 0.3, tip.y * 0.7 + base.y * 0.3);
    ctx.stroke();
  }

  // body: cylindrical shading in bands (shadow edges, lit back)
  const sides = (i: number) => Math.sign(f[i]);
  const shade: [number, number, string][] = [
    [-0.5, 0.5, '#4a060c'], [-0.46, 0.4, '#6e0a12'], [-0.42, 0.28, '#8f0f17'], [-0.38, 0.14, '#a8141c'],
    [-0.34, 0.0, '#bf1a20'], [-0.3, -0.12, '#d42a24'], [-0.26, -0.18, 'rgba(250, 110, 80, 0.55)'],
  ];
  for (const [a, b, col] of shade) { band(i => a * sides(i), i => b * sides(i)); ctx.fillStyle = col; ctx.fill(); }

  // overlapping scales, lit from above: filled plates, dark lower rim, bright upper rim
  const rows = 4;
  for (let i = 3; i < n - 2; i += 2) {
    const ang = Math.atan2(ty[i], tx[i]);
    const r = w[i] * 0.17;
    for (let row = 0; row < rows; row++) {
      const k = (-0.4 + row * (0.56 / (rows - 1)) + ((i >> 1) % 2 ? 0.08 : 0)) * sides(i);
      if (Math.abs(k) > 0.46) continue;
      const p = off(i, k);
      const lit = 1 - Math.abs(k * sides(i) + 0.22) * 1.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, ang + Math.PI * 0.5, ang + Math.PI * 1.5);
      ctx.closePath();
      ctx.fillStyle = `rgba(${Math.round(150 + 70 * lit)}, ${Math.round(18 + 30 * lit)}, ${Math.round(26 + 20 * lit)}, 0.9)`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 1, 4, 0.8)';
      ctx.lineWidth = Math.max(1, W * 0.03);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x - tx[i] * r * 0.2, p.y - ty[i] * r * 0.2, r * 0.68, ang + Math.PI * 0.7, ang + Math.PI * 1.3);
      ctx.strokeStyle = `rgba(255, 170, 140, ${0.25 + 0.4 * Math.max(0, lit)})`;
      ctx.lineWidth = Math.max(0.8, W * 0.022);
      ctx.stroke();
    }
  }
  // painted grain, like the crest's print texture
  ctx.save();
  band(() => -0.5, () => 0.5);
  ctx.clip();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = grain(ctx);
  ctx.fillRect(-1e4, -1e4, 2e4, 2e4);
  ctx.restore();

  // belly plates: cream, shaded toward the edge, curved seams
  const i0 = Math.round(n * 0.05);
  band(i => 0.12 * sides(i), i => 0.5 * sides(i), i0, n - 1); ctx.fillStyle = '#e9cfa6'; ctx.fill();
  band(i => 0.36 * sides(i), i => 0.5 * sides(i), i0, n - 1); ctx.fillStyle = 'rgba(150, 92, 52, 0.55)'; ctx.fill();
  ctx.strokeStyle = 'rgba(110, 60, 30, 0.8)';
  ctx.lineWidth = Math.max(1, W * 0.03);
  for (let i = i0 + 2; i < n - 1; i += 3) {
    const a = off(i, 0.12 * sides(i)), b = off(i, 0.5 * sides(i)), m = off(Math.max(0, i - 1), 0.31 * sides(i));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(m.x, m.y, b.x, b.y); ctx.stroke();
  }

  // heavy ink outline, as on the crest
  band(() => -0.5, () => 0.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.6, W * 0.07);
  ctx.stroke();

  legs.forEach(u => leg(ctx, u, false));
  tailFlame(ctx, spine, W, t);
  return head(ctx, spine, n, w[n - 1], f[n - 1], memo);

  function leg(c: CanvasRenderingContext2D, u: number, far: boolean) {
    const i = Math.round(u * (n - 1));
    const s = Math.sign(f[i]);
    const base = off(i, 0.3 * s);
    const sw = Math.sin(t * 2 + u * 9 + (far ? 1.6 : 0)) * 0.22;
    const nx = -ty[i] * s, ny = tx[i] * s;
    const L = w[i];
    const shift = far ? 0.45 : 0;
    const b0 = { x: base.x - tx[i] * L * shift, y: base.y - ty[i] * L * shift };
    const knee = { x: b0.x + nx * L * 0.85 - tx[i] * L * (0.25 + sw), y: b0.y + ny * L * 0.85 - ty[i] * L * (0.25 + sw) };
    const foot = { x: knee.x + nx * L * 0.35 + tx[i] * L * 0.55, y: knee.y + ny * L * 0.35 + ty[i] * L * 0.55 };
    // tapered, muscled limb: shoulder -> elbow -> wrist
    const seg = (A: Pt, B: Pt, wa: number, wb: number, col: string) => {
      const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
      const bulge = { x: (A.x + B.x) / 2 + px * wa * 0.35, y: (A.y + B.y) / 2 + py * wa * 0.35 };
      c.beginPath();
      c.moveTo(A.x + px * wa, A.y + py * wa);
      c.quadraticCurveTo(bulge.x + px * wa * 0.6, bulge.y + py * wa * 0.6, B.x + px * wb, B.y + py * wb);
      c.lineTo(B.x - px * wb, B.y - py * wb);
      c.lineTo(A.x - px * wa, A.y - py * wa);
      c.closePath();
      c.fillStyle = col; c.fill();
      c.strokeStyle = INK; c.lineWidth = Math.max(1.2, W * 0.045); c.stroke();
      // muscle highlight
      c.beginPath();
      c.moveTo(A.x + px * wa * 0.5, A.y + py * wa * 0.5);
      c.quadraticCurveTo(bulge.x + px * wa * 0.5, bulge.y + py * wa * 0.5, B.x + px * wb * 0.4, B.y + py * wb * 0.4);
      c.strokeStyle = far ? 'rgba(200,60,40,0.25)' : 'rgba(255,120,90,0.5)'; c.lineWidth = Math.max(1, wb * 0.5); c.stroke();
    };
    seg(b0, knee, L * 0.26, L * 0.15, far ? '#6d0b12' : '#b3161e');
    seg(knee, foot, L * 0.15, L * 0.1, far ? '#5c0810' : '#a3121b');
    c.beginPath(); c.arc(knee.x, knee.y, L * 0.15, 0, Math.PI * 2); c.fillStyle = far ? '#6d0b12' : '#b3161e'; c.fill();
    // elbow flame tuft
    c.fillStyle = far ? '#7a0b12' : '#d0231f';
    c.beginPath();
    c.moveTo(knee.x, knee.y);
    c.quadraticCurveTo(knee.x - tx[i] * L * 0.6 + nx * L * 0.1, knee.y - ty[i] * L * 0.6 + ny * L * 0.1, knee.x - tx[i] * L * 0.9 - nx * L * 0.25, knee.y - ty[i] * L * 0.9 - ny * L * 0.25);
    c.quadraticCurveTo(knee.x - tx[i] * L * 0.3, knee.y - ty[i] * L * 0.3, knee.x + nx * L * 0.12, knee.y + ny * L * 0.12);
    c.fill();
    c.strokeStyle = INK; c.lineWidth = Math.max(1, W * 0.035); c.stroke();
    // four curved talons
    for (let k = -1.5; k <= 1.5; k += 1) {
      const dx = tx[i] * L * 0.32 + nx * L * 0.13 * k, dy = ty[i] * L * 0.32 + ny * L * 0.13 * k;
      c.strokeStyle = INK; c.lineWidth = L * 0.12;
      c.beginPath(); c.moveTo(foot.x, foot.y); c.quadraticCurveTo(foot.x + dx, foot.y + dy, foot.x + dx * 1.2 + nx * L * 0.15, foot.y + dy * 1.2 + ny * L * 0.15); c.stroke();
      c.strokeStyle = '#f3e2c4'; c.lineWidth = L * 0.06; c.stroke();
    }
  }
}

function tailFlame(ctx: CanvasRenderingContext2D, spine: Pt[], W: number, t: number) {
  const tail = spine[0], tb = spine[Math.min(5, spine.length - 1)];
  const ta = Math.atan2(tail.y - tb.y, tail.x - tb.x);
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(ta);
  for (let k = -3; k <= 3; k++) {
    const len = W * (1.9 - Math.abs(k) * 0.28);
    const y1 = k * W * 0.3 + Math.sin(t * 3 + k) * W * 0.2;
    ctx.beginPath();
    ctx.moveTo(-W * 0.2, 0);
    ctx.quadraticCurveTo(len * 0.5, y1 * 0.8, len, y1 * 1.4 + Math.sin(t * 2.2 + k) * W * 0.25);
    ctx.strokeStyle = INK; ctx.lineWidth = W * 0.2; ctx.stroke();
    ctx.strokeStyle = Math.abs(k) % 2 ? '#c0161d' : '#f1dcc0'; ctx.lineWidth = W * 0.13; ctx.stroke();
  }
  ctx.restore();
}

function head(ctx: CanvasRenderingContext2D, spine: Pt[], n: number, neckW: number, fHead: number, memo: DragonMemo): Mouth | null {
  const p = spine[n - 1], q = spine[Math.max(0, n - 6)];
  const ang = Math.atan2(p.y - q.y, p.x - q.x);
  memo.roll += ((fHead >= 0 ? 1 : -1) - memo.roll) * 0.12;
  const roll = Math.sign(memo.roll || 1) * Math.max(0.5, Math.abs(memo.roll));
  const k = (neckW * 1.08) / NECK_W;
  if (!HEAD?.complete || !HEAD.naturalWidth) return null;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  ctx.scale(k, k * roll);
  ctx.rotate(-A0);
  ctx.drawImage(HEAD, -ANCHOR.x, -ANCHOR.y);
  ctx.restore();
  // mouth position in world space
  const mx = MOUTH.x - ANCHOR.x, my = MOUTH.y - ANCHOR.y;
  const c0 = Math.cos(-A0), s0 = Math.sin(-A0);
  const lx = (mx * c0 - my * s0) * k, ly = (mx * s0 + my * c0) * k * roll;
  const c1 = Math.cos(ang), s1 = Math.sin(ang);
  return { x: p.x + lx * c1 - ly * s1, y: p.y + lx * s1 + ly * c1, dir: ang + 0.12 * roll, k };
}
