import { useEffect, useRef } from 'react';
import type { Pt } from './draw';
import { Dragon3D, headReach, loadDragon } from './dragon3d';
import { Path, ctrlLength } from './path';
import { Breath } from './breath';
import { edgeBlend } from './edgeBlend';
import { schoolRowPath } from './schoolRowPath';

/**
 * The home page dragon. One fixed canvas behind the content.
 * Elements marked `data-dragon="<order>"` are waypoints; `data-dragon-coil` adds a loop after one.
 * Scroll moves the head along the path and an idle wave keeps it breathing. A soft right margin keeps the whole
 * dragon, head and mane included, on screen.
 */
export default function DragonTrail() {
  const ref = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d')!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const PER = 24;
    let vw = 0, vh = 0, dpr = 1, W = 40, L = 1000;
    let path: Path | null = null;
    let isSchoolRow = false;
    let trig: number[] = [], sAt: number[] = [];
    let s = NaN, t = 0, last = performance.now(), raf = 0, disposed = false;
    const breath = new Breath();
    const d3 = Dragon3D.for(glRef.current!);

    const build = () => {
      vw = cv.clientWidth; vh = cv.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 1.5 : 2);
      cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
      W = Math.max(46, Math.min(92, vw * 0.068));
      d3.resize(vw, vh, Math.min(dpr, 1.75));
      L = d3.lengthFor(W);
      const sy = window.scrollY;
      const els = [...document.querySelectorAll<HTMLElement>('[data-dragon]')]
        .sort((a, b) => Number(a.dataset.dragon) - Number(b.dataset.dragon));
      if (!els.length) { path = null; return; }
      const ctrl: Pt[] = [];
      const anchorIdx: number[] = [];
      const clampX = (x: number) => Math.max(vw * 0.06, Math.min(vw * 0.94, x));
      isSchoolRow = vw > 760 && els.length > 1 && els.every(el => el.closest('.sch-path'));
      if (isSchoolRow) {
        const row = schoolRowPath(els.map(el => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 + sy };
        }), vw, vh);
        ctrl.push(...row.points);
        anchorIdx.push(...row.anchorIndices);
      } else {
      // lead-in so the whole body is already on stage at the top of the page
      ctrl.push({ x: -0.25 * vw, y: 1.15 * vh }, { x: 0.12 * vw, y: 0.92 * vh }, { x: 0.42 * vw, y: 1.02 * vh });
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const a = { x: r.left + r.width / 2, y: r.top + r.height / 2 + sy };
        if (i === 0) {
          // Turn back toward the logo, presenting the face in profile rather than nose-first.
          ctrl.push({ x: vw * 0.98, y: a.y + vh * 0.28 }, { x: vw * 0.98, y: a.y });
        }
        if (i > 0) {
          const p = ctrl[ctrl.length - 1];
          if (Math.abs(a.y - p.y) > 220) {
            const swing = (i % 2 ? 1 : -1) * vw * 0.32;
            ctrl.push({ x: clampX((p.x + a.x) / 2 + swing), y: (p.y + a.y) / 2 });
          } else {
            ctrl.push({ x: (p.x + a.x) / 2, y: (p.y + a.y) / 2 + (i % 2 ? -1 : 1) * Math.min(70, vh * 0.08) });
          }
        }
        anchorIdx.push(ctrl.length);
        ctrl.push(a);
        if (el.hasAttribute('data-dragon-coil')) {
          const R = Math.min(150, vw * 0.13);
          const dir = a.x > vw / 2 ? -1 : 1;
          const c = { x: a.x + dir * R, y: a.y };
          const a0 = dir > 0 ? Math.PI : 0;
          for (let k = 1; k <= 4; k++) {
            const ang = a0 + (k * Math.PI * dir) / 2;
            ctrl.push({ x: c.x + Math.cos(ang) * R, y: c.y + Math.sin(ang) * R });
          }
        }
      });
      const lastA = ctrl[ctrl.length - 1];
      ctrl.push({ x: clampX(lastA.x + vw * 0.2), y: lastA.y + vh * 0.6 }, { x: lastA.x - vw * 0.1, y: lastA.y + vh * 1.4 });
      }
      path = new Path(ctrl, PER);
      sAt = anchorIdx.map(i => ctrlLength(path!, i, PER));
      trig = [];
      anchorIdx.forEach((ai, i) => {
        const docY = ctrl[ai].y;
        trig.push(i === 0 ? 0 : Math.max(docY - vh * 0.58, trig[i - 1] + 70));
      });
      if (Number.isNaN(s)) s = target();
    };

    const target = () => {
      if (!path) return 0;
      const y = window.scrollY;
      if (y <= trig[0]) return sAt[0];
      for (let i = 1; i < trig.length; i++) {
        if (y < trig[i]) return sAt[i - 1] + ((sAt[i] - sAt[i - 1]) * (y - trig[i - 1])) / (trig[i] - trig[i - 1]);
      }
      const k = trig.length - 1;
      return Math.min(path.length, sAt[k] + (y - trig[k]) * 1.2);
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!reduce) t += dt;
      const tg = target() + (reduce ? 0 : Math.sin(t * 0.9) * 12);
      s = reduce || !Number.isFinite(s) ? tg : s + (tg - s) * (1 - Math.exp(-dt * 5));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (path) {
        const sy = window.scrollY;
        const step = W * 0.2;
        const spine = path.spine(s - L, s, step).map(p => ({ x: p.x, y: p.y - sy }));
        const n = spine.length;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          const a = spine[Math.max(0, i - 1)], b = spine[Math.min(n - 1, i + 1)];
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const env = Math.min(1, u * 5) * (1 - 0.7 * Math.max(0, (u - 0.85) / 0.15));
          const wave = reduce ? 0 : Math.sin(u * 5 - t * 1.4) * W * 0.5 * env;
          spine[i] = { x: spine[i].x - (dy / len) * wave, y: spine[i].y + (dx / len) * wave };
        }
        // smooth out kinks from the path's control points so the long 3D body reads as one fluid curve
        for (let pass = 0; pass < 5; pass++) {
          const r = Math.max(2, Math.round(n / 16));
          const src = spine.map(p => ({ ...p }));
          for (let i = 1; i < n - 1; i++) {
            let x = 0, y = 0, c = 0;
            for (let k = -r; k <= r; k++) { const j = Math.min(n - 1, Math.max(0, i + k)); x += src[j].x; y += src[j].y; c++; }
            spine[i] = { x: x / c, y: y / c };
          }
        }
        // soft right margin: anything heading past it eases back, leaving room for the head and mane in front
        const lim = vw - Math.max(24, vw * 0.04) - headReach(W), soft = W * 3;
        const blend = edgeBlend(sy, vh);
        for (let i = 0; i < n; i++) {
          const x = spine[i].x, e = x - (lim - soft);
          if (!isSchoolRow && e > 0 && blend > 0) {
            const correctedX = lim - soft * Math.exp(-e / soft);
            spine[i] = { x: x + (correctedX - x) * blend, y: spine[i].y };
          }
        }
        const minY = Math.min(...spine.map(p => p.y)), maxY = Math.max(...spine.map(p => p.y));
        const onStage = maxY > -W * 4 && minY < vh + W * 4;
        L = d3.lengthFor(W);
        if (onStage && d3.ready) d3.setSpine(spine.map((p, i) => ({ ...p, z: reduce ? 0 : Math.sin((i / (n - 1)) * 4 - t * 1.1) * W * 0.35 })), W);
        else d3.visible = false;
        d3.render();
        const mouth = d3.mouth(W);
        breath.update(dt, t, mouth, W, reduce ? 'off' : 'cycle', d3.jawOpen());
        breath.draw(ctx, mouth, W);
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const ro = new ResizeObserver(() => { build(); kick(); });
    ro.observe(document.body);
    ro.observe(cv);
    window.addEventListener('scroll', kick, { passive: true });
    build();
    kick();
    loadDragon().then(() => { if (!disposed) { build(); kick(); } }).catch(() => {});
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      d3.release();
      ro.disconnect();
      window.removeEventListener('scroll', kick);
    };
  }, []);

  return (
    <>
      <canvas ref={glRef} className="dragon-canvas" aria-hidden="true" />
      <canvas ref={ref} className="dragon-canvas dragon-breath-canvas" aria-hidden="true" />
    </>
  );
}
