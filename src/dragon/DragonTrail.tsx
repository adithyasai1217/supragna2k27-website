import { useEffect, useRef, useState } from 'react';
import type { Pt } from './draw';
import { Dragon3D, loadDragon } from './dragon3d';
import { waypointDistance, easeScrollTravel } from './waypointMotion';
import { Path, ctrlLength } from './path';
import { Breath } from './breath';
import { dragonLeadIn, heroDeparture } from './leadIn';
import { schoolRowPath } from './schoolRowPath';
import { schoolFlightLane } from './schoolFlightLane';
import { mobileBodyWidth, mobileFlightLane } from './mobileFlight';
import { aboutBodyWidth, aboutLeadIn, aboutCommitteeLane, aboutSchoolExitLane, aboutScrollStops } from './aboutFlight';
import { circleApproach, circleBridge, circleExit, circleSpine } from './schoolCircleFlight';

/**
 * The home page dragon. One fixed canvas behind the content.
 * Elements marked `data-dragon="<order>"` are waypoints; `data-dragon-coil` adds a loop after one.
 * Scroll moves the head along the path and an idle wave keeps it breathing.
 * Turns may extend off-screen so the body never gets squeezed against the viewport edge.
 */
export default function DragonTrail({ variant = 'default' }: { variant?: 'default' | 'about' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext('2d');
    if (!ctx) { setFailed(true); return; }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = motion.matches;
    const PER = 24;
    let vw = 0, vh = 0, dpr = 1, W = 40, L = 1000;
    let path: Path | null = null;
    let aboutProfileDistance: number | undefined;
    let isSchoolRow = false;
    let circleRange: [number, number] | undefined;
    let trig: number[] = [], sAt: number[] = [], settle: boolean[] = [];
    let s = NaN, t = 0, last = performance.now(), raf = 0, disposed = false;
    const breath = new Breath();
    const d3 = Dragon3D.tryFor(glRef.current!);
    // Decoration must never prevent navigation, reading or registration.
    if (!d3) { setFailed(true); return; }
    const gl = glRef.current!;
    const onError = () => setFailed(true), onReady = () => setFailed(!d3.ready);
    gl.addEventListener('dragonerror', onError);
    gl.addEventListener('dragonready', onReady);
    const readinessTimer = window.setTimeout(() => { if (!disposed && !d3.ready) setFailed(true); }, 15000);

    const build = () => {
      const previousTarget = path ? target() : NaN;
      const previousLength = L;
      vw = cv.clientWidth; vh = cv.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, vw <= 760 ? 1 : 2);
      if (cv.width !== Math.round(vw * dpr)) cv.width = Math.round(vw * dpr);
      if (cv.height !== Math.round(vh * dpr)) cv.height = Math.round(vh * dpr);
      W = vw <= 760 ? mobileBodyWidth(vw) : variant === 'about' ? aboutBodyWidth(vw) : Math.max(68, Math.min(144, vw * 0.105));
      d3.resize(vw, vh, Math.min(window.devicePixelRatio || 1, vw <= 760 ? 1.5 : 1.75));
      L = d3.lengthFor(W, true);
      const sy = window.scrollY;
      const els = [...document.querySelectorAll<HTMLElement>('[data-dragon]')]
        // Phones have no inter-column gutter: begin at the school medallions
        // rather than drawing the long body across the introductory paragraphs.
        .filter(el => !(variant === 'about' && vw <= 900 && (el.hasAttribute('data-dragon-gutter') || el.hasAttribute('data-dragon-hero'))))
        .sort((a, b) => Number(a.dataset.dragon) - Number(b.dataset.dragon));
      if (!els.length) { path = null; return; }
      const ctrl: Pt[] = [];
      const anchorIdx: number[] = [];
      const circleIndices: number[] = [];
      const isCircle = (el: HTMLElement) => !!el.closest('.ev-rows') || (variant === 'about' && !!el.closest('.sch-path'));
      let profileAnchor: number | undefined;
      const aboutSchools = variant === 'about' ? els.filter(el => el.closest('.sch-path')) : [];
      const lastSchool = aboutSchools.at(-1);
      const lastSchoolRect = lastSchool?.getBoundingClientRect();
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
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const a = { x: r.left + r.width / 2, y: r.top + r.height / 2 + sy };
        const circle = isCircle(el);
        if (variant === 'about' && (el.hasAttribute('data-dragon-gutter') || el.hasAttribute('data-dragon-hero'))) {
          const split = el.closest('section')!.querySelector('.about-flight-copy')!.getBoundingClientRect();
          a.x = Math.min(vw - W * 1.6, split.right - W * 1.5);
          if (el.hasAttribute('data-dragon-hero')) {
            const hero = document.querySelector('.page-band')!.getBoundingClientRect();
            a.y = hero.top + sy + hero.height * 0.6;
          } else {
            const section = el.closest('section')!.getBoundingClientRect();
            a.y = section.top + sy + section.height * 0.62;
          }
        }
        if (!circle && (el.closest('.ev-rows') || (vw <= 760 && el.closest('.sch-path')))) {
          a.x = schoolFlightLane(a, vw).x;
        }
        if (variant === 'about' && (el.hasAttribute('data-dragon-committee') || el.hasAttribute('data-dragon-footer'))) {
          const section = el.closest('section')!.getBoundingClientRect();
          const wrap = el.closest('section')!.querySelector('.wrap')!.getBoundingClientRect();
          a.x = aboutCommitteeLane(vw, W, wrap.left);
          if (lastSchoolRect) a.x = aboutSchoolExitLane(lastSchoolRect.left + lastSchoolRect.width / 2, a.x, W);
          a.y = section.top + sy + section.height * Number(el.dataset.dragonCommittee ?? 1);
          if (el.hasAttribute('data-dragon-footer')) {
            const footer = document.querySelector('.sp-footer')!.getBoundingClientRect();
            a.y = footer.top + sy + footer.height * 0.4;
          }
        }
        if (vw <= 760 && !circle && !el.classList.contains('h-dragon-rest')) {
          a.x = mobileFlightLane(a.y, vw, vh);
        }
        if (i === 0) {
          if (variant === 'about') {
            ctrl.push(...aboutLeadIn(a, L, vh, W, el.hasAttribute('data-dragon-hero')));
          } else if (el.classList.contains('ev-anchor')) {
            ctrl.push({ x: a.x + W * 4, y: a.y - L }, { x: a.x + W * 2, y: a.y - L * 0.45 });
          } else ctrl.push(...dragonLeadIn(vw, vh, W, a));
        }
        if (i > 0) {
          const p = ctrl[ctrl.length - 1];
          if (circle && el.closest('.ev-rows') && !isCircle(els[i - 1]) && vw > 760) {
            ctrl.push(...circleApproach(p, a, W));
          } else if (circle && isCircle(els[i - 1]) && (vw <= 760 || el.closest('.ev-rows'))) {
            ctrl.push(...circleBridge(p, a));
          } else if (vw <= 760) {
            // Intermediate stations keep long single-column sections from becoming a straight chute.
            const gap = a.y - p.y;
            const stations = Math.min(64, Math.ceil(gap / Math.max(180, vh * 0.24)));
            if (gap > W * 4) for (let station = 1; station < stations; station++) {
              const y = p.y + gap * station / stations;
              ctrl.push({ x: mobileFlightLane(y, vw, vh), y });
            }
          } else if (variant === 'about' && (el.hasAttribute('data-dragon-committee') || el.hasAttribute('data-dragon-footer'))) {
            if (lastSchool && els[i - 1] === lastSchool) {
              ctrl.push(...circleExit(p, a, vw, W));
              // Start the descent banking after leaving the row, not while crossing Law.
              profileAnchor = ctrl.length - 2;
            } else ctrl.push({ x: a.x, y: (p.y + a.y) / 2 });
          } else if (variant === 'about' && el.hasAttribute('data-dragon-gutter')) {
            ctrl.push({ x: a.x + W * 0.25, y: p.y + W * 2 }, { x: a.x + W * 0.15, y: a.y - W * 2 });
          } else if (variant === 'about' && el.closest('.sch-path') && els[i - 1].hasAttribute('data-dragon-gutter')) {
            const title = el.closest('section')?.querySelector('.sec-head')?.getBoundingClientRect();
            const approachY = Math.min(a.y - W, Math.max(p.y + W, title ? title.top + sy - W : a.y - W * 3));
            ctrl.push({ x: -W * 3, y: approachY }, { x: -W * 3, y: a.y });
          } else if (i === 1 && els[0].classList.contains('h-dragon-rest')) {
            ctrl.push(...heroDeparture(vh, W, p, a));
          }
        }
        anchorIdx.push(ctrl.length);
        if (circle) circleIndices.push(ctrl.length);
        ctrl.push(a);
        if (el.hasAttribute('data-dragon-coil')) {
          const R = Math.max(W * 3.5, Math.min(150, vw * 0.13));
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
      if (variant === 'about' && vw > 900) {
        ctrl.push({ x: -W * 4, y: lastA.y + W }, { x: -W * 5, y: lastA.y + vh * 1.4 });
      } else if (els.at(-1)?.closest('.ev-rows')) {
        const exit = { x: clampX(lastA.x + vw * 0.2), y: lastA.y + vh * 0.6 };
        const end = { x: lastA.x - vw * 0.1, y: lastA.y + vh * 1.4 };
        ctrl.push(...circleApproach(lastA, exit, W), exit, ...circleApproach(exit, end, W), end);
      } else ctrl.push({ x: clampX(lastA.x + vw * 0.2), y: lastA.y + vh * 0.6 }, { x: lastA.x - vw * 0.1, y: lastA.y + vh * 1.4 });
      }
      path = new Path(ctrl, PER);
      circleRange = circleIndices.length ? [ctrlLength(path, circleIndices[0], PER), ctrlLength(path, circleIndices[circleIndices.length - 1], PER)] : undefined;
      aboutProfileDistance = profileAnchor === undefined ? undefined : ctrlLength(path, profileAnchor, PER);
      sAt = anchorIdx.map(i => ctrlLength(path!, i, PER));
      settle = els.map(isCircle);
      trig = [];
      anchorIdx.forEach((ai, i) => {
        const docY = ctrl[ai].y;
        trig.push(i === 0 ? (isCircle(els[i]) ? Math.max(0, docY - vh * 0.58) : 0) : Math.max(docY - vh * 0.58, trig[i - 1] + 70));
      });
      if (variant === 'about' && els.at(-1)?.hasAttribute('data-dragon-footer')) {
        trig = aboutScrollStops(trig, Math.max(0, document.documentElement.scrollHeight - vh));
      }
      // Public geometry only: lets browser checks verify the rendered route after reflow.
      gl.dataset.dragonWaypoints = JSON.stringify(els.flatMap((el, i) => isCircle(el) ? [{
        order: Number(el.dataset.dragon), x: ctrl[anchorIdx[i]].x, y: ctrl[anchorIdx[i]].y, scroll: trig[i],
      }] : []));
      if (Number.isNaN(s)) s = target();
      else if (Number.isFinite(previousTarget)) s = target() + (s - previousTarget) * (L / previousLength);
    };

    const target = () => {
      if (!path) return 0;
      return waypointDistance(window.scrollY, trig, sAt, path.length, settle);
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed || document.hidden) return;
      try {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (document.querySelector('.tx-mobile, .tx[data-phase="opening"], .tx[data-phase="waiting"]')) {
        // The transition owns the screen. Avoid skinning two dragons at once.
        if (!reduce) raf = requestAnimationFrame(frame);
        return;
      }
      if (!reduce) t += dt;
      const tg = target();
      const next = easeScrollTravel(s, tg, dt, reduce);
      const travelSpeed = Number.isFinite(s) && dt > 0 ? Math.abs(next - s) / (dt * W) : 0;
      s = next;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (path) {
        const sy = window.scrollY;
        const followsCircles = circleRange && s >= circleRange[0] - W * 2 && s <= circleRange[1] + W * 2;
        const blend = circleRange ? Math.max(0, Math.min(1, (s - circleRange[0] + W * 2) / (W * 2), (circleRange[1] + W * 2 - s) / (W * 2))) : 0;
        const spine = (followsCircles ? circleSpine(path, s, L, W, blend * blend * (3 - 2 * blend)) : path.glide(s - L, s, W * 0.24, W * 2.5))
          .map(p => ({ x: p.x, y: p.y - sy, z: 0 }));
        const minY = Math.min(...spine.map(p => p.y)), maxY = Math.max(...spine.map(p => p.y));
        const onStage = maxY > -W * 4 && minY < vh + W * 4;
        L = d3.lengthFor(W, true);
        const profileStart = aboutProfileDistance === undefined ? undefined : (aboutProfileDistance - (s - L)) / L;
        if (onStage && d3.ready) d3.setSpine(spine, W, profileStart, travelSpeed);
        else d3.visible = false;
        d3.render(now);
        const mouth = d3.mouth(W);
        breath.update(dt, t, mouth, W, reduce || variant === 'about' ? 'off' : 'cycle', d3.jawOpen());
        breath.draw(ctx, mouth, W);
      }
      if (!reduce) raf = requestAnimationFrame(frame);
      } catch { setFailed(true); }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const onMotion = () => { reduce = motion.matches; last = performance.now(); kick(); };
    const onVisibility = () => { if (!document.hidden) { last = performance.now(); kick(); } };
    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);

    const rebuild = () => { try { build(); kick(); } catch { setFailed(true); } };
    const ro = new ResizeObserver(rebuild);
    ro.observe(document.body);
    ro.observe(cv);
    window.addEventListener('scroll', kick, { passive: true });
    rebuild();
    loadDragon().then(() => { if (!disposed) rebuild(); }).catch(() => {});
    return () => {
      disposed = true;
      clearTimeout(readinessTimer);
      cancelAnimationFrame(raf);
      d3.release();
      ro.disconnect();
      window.removeEventListener('scroll', kick);
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.removeEventListener('dragonerror', onError);
      gl.removeEventListener('dragonready', onReady);
    };
  }, [variant]);

  return (
    <>
      {failed && <img className="dragon-fallback" src={`${import.meta.env.BASE_URL}images/dragon-head.webp`} alt="" aria-hidden="true" />}
      <canvas ref={glRef} className="dragon-canvas" aria-hidden="true" />
      <canvas ref={ref} className="dragon-canvas dragon-breath-canvas" aria-hidden="true" />
    </>
  );
}
