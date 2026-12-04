// The SUPRAGNA dragon, built entirely in code with three.js: crimson scaled body with cream belly plates, ribbed
// flame fins down the back (no legs, as on the crest), a fanned flame-and-hair tail, and a big bulky crimson head:
// gold brow ridges and cheek plates, amber eyes, deep jaw with fangs, long ridged ivory horns, a flowing layered mane
// with cream locks, and S-curled gold whiskers.
// The body follows any spine (tail -> head, in screen px); the head roars on a cycle that also drives the fire breath.
import * as THREE from 'three';
import { RyuLimbs } from './RyuLimbs';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Mouth } from './draw';

export type P3 = { x: number; y: number; z: number }; // screen px (y down), z toward the viewer in px

/** Kept for callers that waited on the old model download; the dragon is generated, so this resolves at once. */
export const loadDragon = () => Promise.resolve();

const LEN = 28;              // long serpentine body, measured in body widths
const RINGS = 180, SEG = 28;
const HEAD = 1.35;           // keep the fuller body in proportion to the head
/** How far the snout (plus whiskers) reaches ahead of the end of the spine, in px. */
export const headReach = (W: number) => W * HEAD * 2.3;
const ROAR = 7.5;            // seconds per roar cycle
const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const profile = (u: number) => (0.12 + 0.88 * Math.sin((Math.PI / 2) * Math.min(1, u / 0.4)) ** 0.8 - 0.2 * smooth(0.8, 1, u)) * Math.sqrt(smooth(0, 0.03, u)) * Math.sqrt(1 - smooth(0.975, 1, u)); // both ends close
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };

// ---------- generated textures ----------
type Pal = { lo: string; mid: string; hi: string; edge: string; rim: string; dorsal: string };
const RED: Pal = { lo: '#2e0306', mid: '#8a0d16', hi: '#c4202a', edge: '#4c050c', rim: 'rgba(255, 195, 100, 0.58)', dorsal: '#4c050c' };
const texCache = new Map<string, { map: THREE.CanvasTexture; normal: THREE.CanvasTexture }>();
/** Overlapping scales (+ belly plates on the red skin) with a normal map computed from a height map. */
function scaleTextures(pal: Pal, belly: boolean) {
  const key = pal.mid + belly;
  const hit = texCache.get(key); if (hit) return hit;
  const Wt = 512, Ht = 256;
  const [col, c] = canvas(Wt, Ht), [, h] = canvas(Wt, Ht);
  const g = c.createLinearGradient(0, 0, 0, Ht);
  g.addColorStop(0, pal.dorsal); g.addColorStop(0.25, pal.mid); g.addColorStop(0.5, pal.mid); g.addColorStop(0.75, pal.mid); g.addColorStop(1, pal.dorsal);
  c.fillStyle = g; c.fillRect(0, 0, Wt, Ht);
  h.fillStyle = '#000'; h.fillRect(0, 0, Wt, Ht);
  const sw = 32, sh = 22;
  for (let row = -1; row <= Ht / sh + 1; row++) {
    for (let k = Wt / sw + 1; k >= -1; k--) {
      const x = k * sw + (row % 2 ? sw / 2 : 0), y = row * sh;
      const scale = (ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.moveTo(x + sw * 0.55, y - sh * 0.62);
        ctx.quadraticCurveTo(x - sw * 0.75, y - sh * 0.75, x - sw * 0.6, y);
        ctx.quadraticCurveTo(x - sw * 0.75, y + sh * 0.75, x + sw * 0.55, y + sh * 0.62);
        ctx.closePath();
      };
      const jitter = 0.85 + ((k * 7 + row * 13) % 10) / 33;
      for (const dx of [0, Wt, -Wt]) {
        c.save(); c.translate(dx, 0); c.globalAlpha = jitter;
        const rg = c.createRadialGradient(x + sw * 0.1, y - sh * 0.15, 1, x, y, sw * 0.8);
        rg.addColorStop(0, pal.hi); rg.addColorStop(0.6, pal.mid); rg.addColorStop(1, pal.lo);
        scale(c); c.fillStyle = rg; c.fill();
        c.globalAlpha = 1; c.strokeStyle = pal.rim; c.lineWidth = 1.5; c.stroke();
        c.restore();
        h.save(); h.translate(dx, 0);
        const hg = h.createRadialGradient(x + sw * 0.2, y, 1, x, y, sw * 0.8);
        hg.addColorStop(0, '#fff'); hg.addColorStop(0.7, '#888'); hg.addColorStop(1, '#000');
        scale(h); h.fillStyle = hg; h.fill();
        h.restore();
      }
    }
  }
  if (belly) {
    const b0 = Ht * 0.36, b1 = Ht * 0.64;
    const bg = c.createLinearGradient(0, b0, 0, b1);
    bg.addColorStop(0, '#8a5a2a'); bg.addColorStop(0.2, '#d9b47a'); bg.addColorStop(0.5, '#f0d7a4'); bg.addColorStop(0.8, '#d9b47a'); bg.addColorStop(1, '#8a5a2a');
    c.fillStyle = bg; c.fillRect(0, b0, Wt, b1 - b0);
    const hb = h.createLinearGradient(0, b0, 0, b1);
    hb.addColorStop(0, '#222'); hb.addColorStop(0.5, '#ddd'); hb.addColorStop(1, '#222');
    h.fillStyle = hb; h.fillRect(0, b0, Wt, b1 - b0);
    for (let x = 0; x <= Wt; x += 42) {
      c.strokeStyle = 'rgba(90, 50, 20, 0.8)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, b0); c.quadraticCurveTo(x - 10, (b0 + b1) / 2, x, b1); c.stroke();
      h.strokeStyle = '#111'; h.lineWidth = 6;
      h.beginPath(); h.moveTo(x, b0); h.quadraticCurveTo(x - 10, (b0 + b1) / 2, x, b1); h.stroke();
    }
  }
  const hd = h.getImageData(0, 0, Wt, Ht).data;
  const [nm, nc] = canvas(Wt, Ht), out = nc.createImageData(Wt, Ht);
  const Hh = (x: number, y: number) => hd[(((y + Ht) % Ht) * Wt + ((x + Wt) % Wt)) * 4] / 255;
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wt; x++) {
    const dx = (Hh(x - 1, y) - Hh(x + 1, y)) * 3, dy = (Hh(x, y - 1) - Hh(x, y + 1)) * 3, l = Math.hypot(dx, dy, 1), o = (y * Wt + x) * 4;
    out.data[o] = (dx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  nc.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(col), normal = new THREE.CanvasTexture(nm);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  const r = { map, normal }; texCache.set(key, r); return r;
}

/** Flowing hair lock: strands along the length, dark root to bright tip, feathered edges (alpha). */
function hairTexture(base: [string, string, string], light: string, dark: string) {
  const [cv, c] = canvas(128, 512);
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, base[0]); g.addColorStop(0.45, base[1]); g.addColorStop(1, base[2]);
  c.fillStyle = g; c.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 46; k++) {
    const x = (k * 37) % 128, w = 0.6 + (k % 3) * 0.5;
    c.strokeStyle = k % 2 ? light : dark; c.globalAlpha = 0.16 + (k % 5) * 0.05; c.lineWidth = w;
    c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 10, 170, x - 12, 340, x + (k % 7) - 3, 512); c.stroke();
  }
  c.globalAlpha = 1;
  // feathered, flame-like silhouette: full at the root, tapering and splitting toward the tip
  const img = c.getImageData(0, 0, 128, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 128; x++) {
    const v = y / 511, u = x / 127, half = 0.48 * (1 - v ** 2.4);
    const a = Math.max(0, Math.min(1, (half - Math.abs(u - 0.5)) * 35));
    img.data[(y * 128 + x) * 4 + 3] = a * 255;
  }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false; // root at v = 0
  return t;
}

/** Warm ivory fins with restrained champagne-gold ribs. */
function finTexture() {
  const [cv, c] = canvas(256, 256);
  const g = c.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, '#a68b62'); g.addColorStop(0.3, '#d3bc90'); g.addColorStop(0.65, '#efdfba'); g.addColorStop(1, '#fff3d8');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 9; k++) {
    const x0 = 150 - k * 6, x1 = 20 + k * 22;
    c.strokeStyle = 'rgba(156, 115, 48, 0.3)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0, 256); c.quadraticCurveTo(x0 - 10, 120, x1, 20 + k * 8); c.stroke();
    c.strokeStyle = 'rgba(255, 244, 188, 0.65)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0 + 3, 256); c.quadraticCurveTo(x0 - 6, 120, x1 + 3, 20 + k * 8); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1.25, 1); t.offset.set(0.5625, 0);
  return t;
}

// ---------- geometry helpers ----------
/** A tapered tube whose centre line can be rewritten every frame. */
class Tube {
  geo = new THREE.BufferGeometry();
  private pos: Float32Array; private nor: Float32Array;
  private T = new THREE.Vector3(); private N = new THREE.Vector3(); private B = new THREE.Vector3();
  private segs: number; private radial: number;
  constructor(segs: number, radial: number, from?: THREE.Color, to?: THREE.Color) {
    this.segs = segs; this.radial = radial;
    const n = (segs + 1) * (radial + 1);
    this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    const idx: number[] = [];
    for (let i = 0; i < segs; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    this.geo.setIndex(idx);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    if (from && to) {
      const col = new Float32Array(n * 3), c = new THREE.Color();
      for (let i = 0; i <= segs; i++) { c.copy(from).lerp(to, (i / segs) ** 1.3); for (let j = 0; j <= radial; j++) col.set([c.r, c.g, c.b], (i * (radial + 1) + j) * 3); }
      this.geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
  }
  update(pts: THREE.Vector3[], radius: (t: number) => number) {
    const { segs, radial, pos, nor, T, N, B } = this;
    T.subVectors(pts[1], pts[0]).normalize();
    N.set(0, 1, 0); if (Math.abs(N.dot(T)) > 0.9) N.set(1, 0, 0);
    for (let i = 0; i <= segs; i++) {
      T.subVectors(pts[Math.min(segs, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      N.addScaledVector(T, -N.dot(T)).normalize();
      B.crossVectors(T, N);
      const r = radius(i / segs), p = pts[i];
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa, o = (i * (radial + 1) + j) * 3;
        pos[o] = p.x + nx * r; pos[o + 1] = p.y + ny * r; pos[o + 2] = p.z + nz * r;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}

/** A flat, textured strip along a curve (hair locks, beard, tail hair). `ref` sets which way the strip faces. */
class Ribbon {
  geo = new THREE.BufferGeometry();
  private pos: Float32Array; private nor: Float32Array; private segs: number;
  private T = new THREE.Vector3(); private Sd = new THREE.Vector3(); private Nm = new THREE.Vector3();
  constructor(segs: number) {
    this.segs = segs;
    this.pos = new Float32Array((segs + 1) * 2 * 3); this.nor = new Float32Array((segs + 1) * 2 * 3);
    const uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= segs; i++) uv.push(0, i / segs, 1, i / segs);
    for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    this.geo.setIndex(idx);
    this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
  }
  update(pts: THREE.Vector3[], width: (t: number) => number, ref: THREE.Vector3, twist = 0) {
    const { segs, pos, nor, T, Sd, Nm } = this;
    for (let i = 0; i <= segs; i++) {
      T.subVectors(pts[Math.min(segs, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      Sd.crossVectors(T, ref).normalize();
      if (twist) Sd.applyAxisAngle(T, twist * (i / segs));
      Nm.crossVectors(Sd, T);
      const w = width(i / segs) / 2, p = pts[i], o = i * 6;
      pos[o] = p.x - Sd.x * w; pos[o + 1] = p.y - Sd.y * w; pos[o + 2] = p.z - Sd.z * w;
      pos[o + 3] = p.x + Sd.x * w; pos[o + 4] = p.y + Sd.y * w; pos[o + 5] = p.z + Sd.z * w;
      nor[o] = nor[o + 3] = Nm.x; nor[o + 1] = nor[o + 4] = Nm.y; nor[o + 2] = nor[o + 5] = Nm.z;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
  }
}

/** Closed elliptical sections for the previous skull and hinged jaw. */
function loft(xs: number[], w: number[], h: number[], c: number[], radial: number, flatBelow = 1, flatAbove = 1) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const n = xs.length;
  xs = [xs[0], ...xs, xs[n - 1]]; w = [0.001, ...w, 0.001]; h = [0.001, ...h, 0.001]; c = [c[0], ...c, c[n - 1]];
  xs.forEach((x, i) => {
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * Math.PI * 2, cy = Math.cos(a);
      pos.push(x, c[i] + cy * h[i] * (cy < 0 ? flatBelow : flatAbove), Math.sin(a) * w[i]);
      uv.push(x * 1.6, j / radial);
    }
  });
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * (radial + 1) + j, b = a + radial + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}

/** Flame-shaped blade, 1 unit tall, pointing up and swept back (-x). UVs follow the shape for the ribbed texture. */
function flameFin() {
  const s = new THREE.Shape();
  s.moveTo(0.3, 0);
  s.quadraticCurveTo(0.25, 0.55, -0.35, 1.0);
  s.quadraticCurveTo(-0.05, 0.55, -0.15, 0.32);
  s.quadraticCurveTo(-0.2, 0.18, -0.4, 0.12);
  s.quadraticCurveTo(-0.25, 0.02, -0.3, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -0.02);
  return g;
}

const instances = new WeakMap<HTMLCanvasElement, Dragon3D>();

type Lock = { rb: Ribbon; root: THREE.Vector3; len: number; width: number; lift: number; out: number; phase: number };
const lockRef = (k: number) => new THREE.Vector3(Math.sin(k * 2.3) * 0.5, Math.sin(k * 1.7) * 0.6, 1).normalize();


export class Dragon3D {
  /** One renderer per canvas (React StrictMode mounts effects twice). */
  static for(canvas: HTMLCanvasElement) { let d = instances.get(canvas); if (!d) instances.set(canvas, (d = new Dragon3D(canvas))); return d; }

  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(28, 1, 10, 20000);
  visible = false;
  readonly ready = true;
  private group = new THREE.Group();
  private vw = 1; private vh = 1;
  private t0 = performance.now();
  private t = 0;

  private bodyGeo = new THREE.BufferGeometry();
  private bpos = new Float32Array(RINGS * (SEG + 1) * 3);
  private bnor = new Float32Array(RINGS * (SEG + 1) * 3);
  private buv = new Float32Array(RINGS * (SEG + 1) * 2);
  private P = Array.from({ length: RINGS }, () => new THREE.Vector3());
  private T = Array.from({ length: RINGS }, () => new THREE.Vector3());
  private Nn = Array.from({ length: RINGS }, () => new THREE.Vector3());
  private S = Array.from({ length: RINGS }, () => new THREE.Vector3());
  private arc = new Float32Array(RINGS);
  private W = 40;

  private finGeo = flameFin();
  private fins: THREE.InstancedMesh;
  private finU: number[] = [];
  private tailFan: THREE.InstancedMesh;
  private tailHair: Ribbon[] = [];
  private head = new THREE.Group();
  private limbs: RyuLimbs;
  private jawPivot = new THREE.Group();
  private locks: Lock[] = [];
  private whiskers: { tube: Tube; side: number }[] = [];
  private beard: { rb: Ribbon; x: number; z: number }[] = [];
  private jaw = 0;
  private hT = new THREE.Vector3(1, 0, 0); private hN = new THREE.Vector3(0, 1, 0); private hInit = false; private lastT = 0;
  private basis = new THREE.Matrix4();
  private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x000000, 0);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    this.scene.add(new THREE.HemisphereLight(0xffd8cc, 0x2a0306, 0.8));
    const key = new THREE.DirectionalLight(0xfff0e0, 2.0); key.position.set(-0.5, 1, 0.9); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xff5530, 2.8); rim.position.set(0.5, 0.3, -1); this.scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffb070, 0.5); fill.position.set(0.6, -0.6, 0.6); this.scene.add(fill);
    this.scene.add(this.group);

    const red = scaleTextures(RED, true);
    const skin = new THREE.MeshPhysicalMaterial({ map: red.map, normalMap: red.normal, normalScale: new THREE.Vector2(1.3, 1.3), roughness: 0.48, metalness: 0.08, clearcoat: 0.22, clearcoatRoughness: 0.4, sheen: 0.16, sheenColor: new THREE.Color('#ffb15a') });
    const finMat = new THREE.MeshPhysicalMaterial({ map: finTexture(), metalness: 0.16, roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.35, side: THREE.DoubleSide });
    const hairRed = new THREE.MeshStandardMaterial({ map: hairTexture(['#4a050c', '#b3161e', '#e2572c'], 'rgba(255,140,100,1)', 'rgba(40,2,6,1)'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
    const hairCream = new THREE.MeshStandardMaterial({ map: hairTexture(['#b98d5a', '#f1dcb4', '#fff3d8'], 'rgba(255,255,240,1)', 'rgba(140,100,60,1)'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
    const hairGold = new THREE.MeshStandardMaterial({ map: hairTexture(['#6e2609', '#d58a26', '#ffe29a'], 'rgba(255,225,155,1)', 'rgba(90,26,5,1)'), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.48, metalness: 0.12 });

    // body tube (positions written every frame)
    const idx: number[] = [];
    for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    this.bodyGeo.setIndex(idx);
    this.bodyGeo.setAttribute('position', new THREE.BufferAttribute(this.bpos, 3).setUsage(THREE.DynamicDrawUsage));
    this.bodyGeo.setAttribute('normal', new THREE.BufferAttribute(this.bnor, 3).setUsage(THREE.DynamicDrawUsage));
    this.bodyGeo.setAttribute('uv', new THREE.BufferAttribute(this.buv, 2).setUsage(THREE.DynamicDrawUsage));
    this.add(new THREE.Mesh(this.bodyGeo, skin));

    // ribbed dorsal fins, tail fan
    for (let u = 0.07; u < 0.9; u += 0.016) this.finU.push(u);
    this.fins = new THREE.InstancedMesh(this.finGeo, finMat, this.finU.length);
    this.tailFan = new THREE.InstancedMesh(this.finGeo, finMat, 7);
    this.add(this.fins); this.add(this.tailFan);
    for (let k = 0; k < 6; k++) {
      const rb = new Ribbon(16);
      this.tailHair.push(rb);
      this.add(new THREE.Mesh(rb.geo, k % 3 === 1 ? hairGold : k % 3 === 2 ? hairCream : hairRed));
    }

    const gold = new THREE.MeshPhysicalMaterial({ color: '#d9a441', roughness: 0.26, metalness: 0.68 });
    const ivory = new THREE.MeshPhysicalMaterial({ color: '#fff1d6', roughness: 0.3, clearcoat: 0.6, emissive: '#3a2a14', emissiveIntensity: 0.25 });
    const crimson = new THREE.MeshPhysicalMaterial({ color: '#b3121c', roughness: 0.45 });
    const mouthMat = new THREE.MeshStandardMaterial({ color: '#7a0a12', roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: '#1e0103', roughness: 0.8 });
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#ad6c24', emissive: '#6b3109', emissiveIntensity: 0.12, roughness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.12 });
    const faceTextures = scaleTextures(RED, false);
    const face = skin.clone(); face.map = faceTextures.map; face.normalMap = faceTextures.normal;
    this.limbs = new RyuLimbs(this.group, face);
    this.buildHead({ face: skin, gold, finMat, hairRed, hairCream, hairGold, ivory, crimson, mouthMat, dark, eyeMat });
    this.group.add(this.head);
  }

  private add(m: THREE.Object3D) { m.frustumCulled = false; this.group.add(m); }

  private buildHead(M: Record<'face' | 'gold' | 'finMat' | 'hairRed' | 'hairCream' | 'hairGold' | 'ivory' | 'crimson' | 'mouthMat' | 'dark' | 'eyeMat', THREE.Material>) {
    const H = this.head; H.matrixAutoUpdate = false;
    const m = (g: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = H) => { const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; parent.add(mesh); return mesh; };
    const sph = new THREE.SphereGeometry(1, 24, 16);
    // Overlapping neck volume bridges the tapered body endpoint and the skull.
    const neck=m(sph,M.crimson); neck.position.set(-0.6,-0.02,0); neck.scale.set(0.68,0.43,0.49);
    m(loft([-0.5,-0.22,0.08,0.38,0.68,0.98,1.24,1.48,1.7,1.9],
      [0.56,0.63,0.65,0.6,0.52,0.45,0.38,0.31,0.23,0.13],
      [0.56,0.63,0.62,0.53,0.43,0.35,0.28,0.22,0.16,0.1],
      [0,0.08,0.15,0.16,0.12,0.08,0.08,0.1,0.11,0.1],32,0.4),M.face);
    const nose=m(sph,M.face); nose.position.set(1.82,0.17,0); nose.scale.set(0.2,0.15,0.29);
    for(const z of [-0.13,0.13]) { const n=m(sph,M.dark); n.position.set(1.94,0.22,z); n.scale.set(0.05,0.04,0.055); }
    const roof=m(sph,M.mouthMat); roof.position.set(1,-0.12,0); roof.scale.set(0.82,0.08,0.36);
    // A closed, dark oral cavity prevents the page background showing through the jaw.
    const cavity=m(sph,M.dark); cavity.position.set(0.72,-0.25,0); cavity.scale.set(0.8,0.26,0.29);
    for(const side of [-1,1]) {
      // Recessed amber eye, framed by two tapered lids rather than an exposed glowing sphere.
      const socket=m(sph,M.dark); socket.position.set(0.66,0.26,side*0.52); socket.scale.set(0.185,0.095,0.038); socket.rotation.z=-0.16;
      const eye=m(sph,M.eyeMat); eye.position.set(0.67,0.26,side*0.546); eye.scale.set(0.145,0.067,0.028); eye.rotation.z=-0.16;
      const pupil=m(sph,M.dark); pupil.position.set(0.69,0.26,side*0.574); pupil.scale.set(0.012,0.052,0.006); pupil.rotation.z=-0.16;
      const highlight=m(sph,M.ivory); highlight.position.set(0.72,0.282,side*0.579); highlight.scale.set(0.014,0.009,0.003);
      for(const upper of [true,false]) {
        const lid=new Tube(20,8);
        lid.update(new THREE.CatmullRomCurve3([
          V(0.49,0.27,side*0.549),
          V(0.62,upper?0.33:0.2,side*0.565),
          V(0.76,upper?0.305:0.2,side*0.563),
          V(0.83,0.235,side*0.538),
        ]).getPoints(20),t=>Math.sin(Math.PI*t)*(upper?0.032:0.021)+0.002);
        m(lid.geo,M.crimson);
      }
      // A low inner brow rises into a sharp crimson sweep toward the horns.
      const browCurve = new THREE.CatmullRomCurve3([
        V(0.94,0.37,side*0.46), V(0.72,0.46,side*0.54),
        V(0.38,0.62,side*0.56), V(-0.05,0.73,side*0.55), V(-0.56,0.9,side*0.5),
      ]);
      const brow = new Tube(32,12);
      brow.update(browCurve.getPoints(32),t=>0.11*Math.sin(Math.PI*(0.08+t*0.92))**0.7+0.002);
      m(brow.geo,M.crimson);
      // Fine gold along the upper outside edge, leaving the eye unobstructed.
      const edge = new Tube(32,6);
      edge.update(browCurve.getPoints(32).map((p,i)=>p.clone().add(V(0,0.065*Math.sin(Math.PI*i/32),side*0.065))),t=>0.017*(1-t)**0.55+0.001);
      m(edge.geo,M.gold);
      for(let k=0;k<2;k++) {
        const tip = new Tube(16,8);
        tip.update(new THREE.CatmullRomCurve3([
          V(0.35-k*0.3,0.62+k*0.09,side*0.52),
          V(0.05-k*0.36,0.85+k*0.06,side*0.55),
          V(-0.38-k*0.4,1.02+k*0.06,side*0.51),
        ]).getPoints(16),t=>0.07*(1-t)**0.8+0.001);
        m(tip.geo,M.crimson);
      }
      const cheek=m(sph,M.gold); cheek.position.set(0.2,0.05,side*0.58); cheek.scale.set(0.22,0.14,0.06);
      const hinge=m(sph,M.crimson); hinge.position.set(0.05,-0.16,side*0.38); hinge.scale.set(0.28,0.25,0.17);
      for(let k=0;k<3;k++) { const f=m(this.finGeo,M.finMat); f.position.set(-k*0.16,-0.05-k*0.1,side*0.6); f.scale.setScalar(0.7-k*0.12); f.rotation.set(side*-1.4,0,0.4+k*0.25); }
      const horn=new Tube(32,12,new THREE.Color('#a76a1e'),new THREE.Color('#fff2d6'));
      horn.update(new THREE.CatmullRomCurve3([V(0.12,0.65,side*0.48),V(-0.1,1.2,side*0.65),V(-0.65,1.7,side*0.76),V(-1.3,2.1,side*0.84),V(-1.5,2.7,side*0.9)]).getPoints(32),t=>0.2*(1-t)**0.8+0.008); m(horn.geo,M.gold);
      for(const [x,y,tipX,tipY] of [[-0.45,1.5,-0.1,2.35],[-1,1.95,-0.7,2.8]]) {
        const tine=new Tube(16,8); tine.update(new THREE.CatmullRomCurve3([V(x,y,side*0.76),V(x+0.15,y+0.35,side*0.85),V(tipX,tipY,side*0.94)]).getPoints(16),t=>0.11*(1-t)**0.8+0.003); m(tine.geo,M.gold);
      }
      const wk=new Tube(48,6,new THREE.Color('#d9a441'),new THREE.Color('#fff0c0')); m(wk.geo,M.gold); this.whiskers.push({tube:wk,side});
    }
    this.jawPivot.position.set(0.1,-0.18,0); H.add(this.jawPivot);
    m(loft([-0.1,0.2,0.5,0.8,1.1,1.36],[0.5,0.48,0.43,0.37,0.3,0.15],[0.2,0.19,0.17,0.15,0.12,0.06],[-0.12,-0.13,-0.12,-0.11,-0.09,-0.05],26,1,0.3),M.face,this.jawPivot);
    const floor=m(sph,M.mouthMat,this.jawPivot); floor.position.set(0.7,-0.02,0); floor.scale.set(0.62,0.06,0.34);
    const tongue=new Tube(16,8); tongue.update(new THREE.CatmullRomCurve3([V(0.25,0,0),V(0.75,0.06,0),V(1.1,0.14,0),V(1.28,0.28,0)]).getPoints(16),t=>0.09*(1-t*0.6)); m(tongue.geo,M.crimson,this.jawPivot);
    const cone=new THREE.ConeGeometry(1,1,10);
    for(const side of [-1,1]) for(let k=0;k<6;k++) {
      const x=0.45+k*0.18, fang=k===5, lfang=k===4;
      if(fang) { const canine=new Tube(20,10); canine.update(new THREE.CatmullRomCurve3([V(x+0.1,-0.12,side*0.29),V(x+0.12,-0.27,side*0.32),V(x+0.05,-0.4,side*0.3),V(x-0.06,-0.47,side*0.26)]).getPoints(20),t=>0.085*(1-t)**0.85+0.001); m(canine.geo,M.ivory); }
      else { const up=m(cone,M.ivory); up.position.set(x+0.1,-0.19,side*(0.32-k*0.025)); up.scale.set(0.032,0.09,0.032); up.rotation.z=Math.PI; }
      const lo=m(cone,M.ivory,this.jawPivot); lo.position.set(x-0.08,0.06+(lfang?0.08:0),side*(0.3-k*0.025)); lo.scale.set(lfang?0.045:0.03,lfang?0.24:0.08,lfang?0.045:0.03);
    }
    for(let k=0;k<56;k++) {
      const goldLock=k%14===13, cream=!goldLock&&k%7!==0, rb=new Ribbon(24);
      m(rb.geo,goldLock?M.hairGold:cream?M.hairCream:M.hairRed);
      const ring=((k*0.618)%1)*Math.PI*1.7-0.85;
      this.locks.push({rb,root:V(-0.25-(k%5)*0.09,0.2+Math.cos(ring)*0.46,Math.sin(ring)*0.56),
        len:(cream||goldLock?2.5:2)+((k*7)%6)*0.17,width:cream||goldLock?0.48+(k%3)*0.08:0.27,
        lift:0.15+Math.cos(ring)*0.4,out:Math.sin(ring)*0.85,phase:k*0.91});
    }
    for(let k=0;k<4;k++) { const rb=new Ribbon(14); m(rb.geo,M.hairCream,this.jawPivot); this.beard.push({rb,x:0.35+k*0.2,z:(k-1.5)*0.13}); }
  }

  lengthFor(W: number) { return W * LEN; }
  jawOpen() { return this.jaw; }

  resize(vw: number, vh: number, dpr: number) {
    this.vw = vw; this.vh = vh;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(vw, vh, false);
    const d = vh / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.camera.aspect = vw / vh;
    this.camera.position.set(vw / 2, -vh / 2, d);
    this.camera.near = d * 0.05; this.camera.far = d * 4;
    this.camera.lookAt(vw / 2, -vh / 2, 0);
    this.camera.updateProjectionMatrix();
  }

  /** Spine from tail to head in screen px; its length sets the body width (length = LEN widths). */
  setSpine(pts: P3[], bodyWidth?: number) {
    if (pts.length < 2) { this.visible = false; return; }
    this.visible = true;
    const m = pts.length, acc = [0];
    for (let i = 1; i < m; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z));
    const Lp = acc[m - 1] || 1, W = (this.W = bodyWidth ?? Lp / LEN);
    let j = 0;
    for (let i = 0; i < RINGS; i++) {
      const s = (i / (RINGS - 1)) * Lp;
      while (j < m - 2 && acc[j + 1] < s) j++;
      const f = Math.min(1, Math.max(0, (s - acc[j]) / ((acc[j + 1] - acc[j]) || 1))), a = pts[j], b = pts[j + 1];
      this.P[i].set(a.x + (b.x - a.x) * f, -(a.y + (b.y - a.y) * f), a.z + (b.z - a.z) * f);
      this.arc[i] = s;
    }
    const up = V(0, 1, 0), tilt = V(0, 0, 0.35);
    for (let i = 0; i < RINGS; i++) {
      const T = this.T[i].subVectors(this.P[Math.min(RINGS - 1, i + 2)], this.P[Math.max(0, i - 2)]).normalize();
      const N = this.Nn[i].copy(up).addScaledVector(T, -T.dot(up)).add(tilt).addScaledVector(T, -T.z * 0.35).normalize();
      if (!Number.isFinite(N.x)) N.copy(i ? this.Nn[i - 1] : up);
      this.S[i].crossVectors(T, N);
    }
    const { bpos, bnor, buv } = this;
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1), R = (W / 2) * profile(u), P = this.P[i], N = this.Nn[i], S = this.S[i];
      for (let k = 0; k <= SEG; k++) {
        const th = (k / SEG) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        const nx = N.x * c + S.x * sn, ny = N.y * c + S.y * sn, nz = N.z * c + S.z * sn;
        const rr = R * (c < 0 ? 1 - 0.14 * -c : 1), ridge = R * 0.12 * Math.max(0, c) ** 8;
        const o = (i * (SEG + 1) + k) * 3;
        bpos[o] = P.x + nx * rr + N.x * ridge; bpos[o + 1] = P.y + ny * rr + N.y * ridge; bpos[o + 2] = P.z + nz * rr + N.z * ridge;
        bnor[o] = nx; bnor[o + 1] = ny; bnor[o + 2] = nz;
        const q = (i * (SEG + 1) + k) * 2;
        buv[q] = this.arc[i] / (W * 3.2); buv[q + 1] = k / SEG;
      }
    }
    this.bodyGeo.attributes.position.needsUpdate = true;
    this.bodyGeo.attributes.normal.needsUpdate = true;
    this.bodyGeo.attributes.uv.needsUpdate = true;
  }

  private ring(u: number) { return Math.min(RINGS - 1, Math.max(0, Math.round(u * (RINGS - 1)))); }

  private animate() {
    const t = this.t, W = this.W;
    this.limbs.update(this.P, this.T, this.Nn, this.S, W, t);
    // roar: the mouth is always a little open (as on the crest) and gapes wide while the fire blasts
    const ph = t % ROAR;
    this.jaw = still ? 0.18 : 0.18 + smooth(1.2, 1.7, ph) * (1 - smooth(3.0, 3.5, ph)) * 0.48 + 0.025 * Math.sin(t * 2.3);
    this.jawPivot.rotation.z = -this.jaw * 0.5;
    // dorsal fins
    this.finU.forEach((u, k) => {
      const i = this.ring(u), R = (W / 2) * profile(u), P = this.P[i], T = this.T[i], N = this.Nn[i], S = this.S[i];
      const h = 1.1 + 0.55 * Math.sin(Math.PI * Math.min(1, (u - 0.07) / 0.83)), sway = Math.sin(t * 2.2 - k * 0.5) * 0.08;
      this.v1.copy(T).multiplyScalar(R * 1.2);
      this.v2.copy(N).addScaledVector(T, -sway).multiplyScalar(R * h);
      this.v3.copy(S).multiplyScalar(R);
      this.basis.makeBasis(this.v1, this.v2, this.v3).setPosition(P.x + N.x * R * 0.78, P.y + N.y * R * 0.78, P.z + N.z * R * 0.78);
      this.fins.setMatrixAt(k, this.basis);
    });
    this.fins.instanceMatrix.needsUpdate = true;
    // tail: a fan of ribbed flame fins with flowing hair locks
    {
      const P = this.P[1], T = this.T[1], N = this.Nn[1], S = this.S[1];
      for (let k = 0; k < 7; k++) {
        const a = (k - 3) * 0.34 + Math.sin(t * 2 + k) * 0.06, sc = W * (1.35 - Math.abs(k - 3) * 0.16);
        // each fin's height runs back and fans out (d); its width lies across it in the same plane (e)
        const ca = Math.cos(a), sa = Math.sin(a);
        this.v2.copy(T).multiplyScalar(-ca).addScaledVector(N, sa).multiplyScalar(sc);
        this.v1.copy(N).multiplyScalar(ca).addScaledVector(T, sa).multiplyScalar(sc * 0.8);
        this.v3.copy(S).multiplyScalar(sc * 0.6);
        this.basis.makeBasis(this.v1, this.v2, this.v3).setPosition(P.x, P.y, P.z);
        this.tailFan.setMatrixAt(k, this.basis);
      }
      this.tailFan.instanceMatrix.needsUpdate = true;
      this.tailHair.forEach((rb, k) => {
        const a = (k - 2.5) * 0.28, len = W * (2.2 - Math.abs(k - 2.5) * 0.2), pts: THREE.Vector3[] = [];
        for (let q = 0; q <= 16; q++) {
          const s = q / 16, wv = Math.sin(s * 4 - t * 3 + k) * 0.22 * s;
          pts.push(P.clone().addScaledVector(T, -len * s).addScaledVector(N, (Math.sin(a) + wv) * len * 0.4 * s));
        }
        rb.update(pts, tt => W * 0.42 * (1 - tt) ** 0.6, S, (k - 2.5) * 0.4);
      });
    }
    // head on the neck: direction from a long stretch of neck, eased over time so it never twitches
    {
      const dt = Math.max(0, Math.min(0.05, t - this.lastT)); this.lastT = t;
      const e = RINGS - 1, P = this.P[e];
      // Keep the face in profile through vertical turns. The body's world-up
      // frame rolls its dorsal surface toward the camera when the tangent rises.
      const Tt = this.v1.subVectors(P, this.P[e - 14]);
      Tt.z = 0;
      if (Tt.lengthSq() < 0.000001) Tt.copy(this.hT);
      Tt.normalize();
      const Nt = this.v2.set(-Tt.y, Tt.x, 0);
      if ((!this.hInit && Nt.y < 0) || (this.hInit && Nt.dot(this.hN) < 0)) Nt.negate();
      if (!this.hInit) { this.hT.copy(Tt); this.hN.copy(Nt); this.hInit = true; }
      const a = still ? 1 : Math.min(1, dt * 8);
      this.hT.lerp(Tt, a).normalize();
      this.hN.lerp(Nt, a).addScaledVector(this.hT, -this.hN.dot(this.hT)).normalize();
      const hS = this.v3.crossVectors(this.hT, this.hN), k = W * HEAD;
      this.head.matrix.makeBasis(this.hT.clone().multiplyScalar(k), this.hN.clone().multiplyScalar(k), hS.multiplyScalar(k)).setPosition(P.x + this.hT.x * W * 0.2, P.y + this.hT.y * W * 0.2, P.z + this.hT.z * W * 0.2);
      this.head.matrixWorldNeedsUpdate = true;
    }
    // mane locks: sweep back and up from the skull, waving, flicking up at the tips
    const zf = V(0, 0, 1);
    this.locks.forEach((lk, k) => {
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 24; q++) {
        const s = q / 24, wv = Math.sin(s * 5 - t * 2.4 + lk.phase) * 0.2 * s, flick = 0.35 * s ** 3;
        pts.push(V(lk.root.x - lk.len * s, lk.root.y + lk.lift * s * (1 - s * 0.4) + wv + flick, lk.root.z + lk.out * s + Math.cos(s * 4 + lk.phase - t * 1.6) * 0.1 * s));
      }
      lk.rb.update(pts, tt => lk.width * (1 - tt) ** 0.5, lockRef(k), Math.sin(k) * 0.3);
    });
    // whiskers: from the snout, back along the jaw, then curling up into an S
    for (const wk of this.whiskers) {
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 48; q++) {
        const s = q / 48, a = s * Math.PI * 1.7, sway = Math.sin(t * 1.8 + wk.side) * 0.12 * s;
        pts.push(V(1.85 - s * 3.0, 0.12 - Math.sin(a) * 0.35 + s * 0.9 + sway, wk.side * (0.32 + s * 0.55)));
      }
      wk.tube.update(pts, tt => 0.035 * (1 - tt) + 0.006);
    }
    for (const bd of this.beard) {
      const pts: THREE.Vector3[] = [];
      for (let q = 0; q <= 14; q++) { const s = q / 14; pts.push(V(bd.x - s * 0.7, -0.2 - s * 0.6 + Math.sin(s * 4 - t * 2 + bd.x * 5) * 0.06 * s, bd.z)); }
      bd.rb.update(pts, () => 0.2, zf);
    }
  }

  /** Mouth position and direction in screen px, for the fire breath. */
  mouth(W: number): Mouth | null {
    void W;
    if (!this.visible) return null;
    this.head.updateMatrixWorld(true);
    const p = V(1.95, -0.15 - this.jaw * 0.2, 0).applyMatrix4(this.head.matrixWorld);
    const q = V(2.9, -0.35 - this.jaw * 0.35, 0).applyMatrix4(this.head.matrixWorld);
    const a = p.project(this.camera), b = q.project(this.camera);
    const sx = (v: THREE.Vector3) => ((v.x + 1) / 2) * this.vw, sy = (v: THREE.Vector3) => ((1 - v.y) / 2) * this.vh;
    return { x: sx(a), y: sy(a), dir: Math.atan2(sy(b) - sy(a), sx(b) - sx(a)), k: this.W / 40 };
  }

  render() {
    this.t = still ? 0 : (performance.now() - this.t0) / 1000;
    this.group.visible = this.visible;
    if (this.visible) this.animate();
    this.renderer.render(this.scene, this.camera);
  }

  /** Free the GPU context once the canvas has really left the page (StrictMode re-runs effects). */
  release() {
    const cv = this.renderer.domElement;
    setTimeout(() => { if (!cv.isConnected) { instances.delete(cv); this.renderer.dispose(); this.renderer.forceContextLoss(); } }, 0);
  }
}
