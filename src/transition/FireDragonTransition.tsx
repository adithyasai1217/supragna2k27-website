import { useEffect, useRef, type RefObject } from 'react';
import { Dragon3D } from '../dragon/dragon3d';
import { Breath } from '../dragon/breath';
import { transitionFlight } from './flight';
import { createFire } from './fire';
import { mobileFlightStep, mobileTransitionWidth } from '../dragon/mobileFlight';
import './transition.css';

type Phase = 'idle' | 'closing' | 'waiting' | 'opening';

const TITLES: Record<string, [string, string]> = {
  '': ['家', 'Home'], events: ['祭', 'Events'], schools: ['学', 'Schools'], aboutus: ['志', 'About'], contact: ['便', 'Contact'],
  register: ['登', 'Register'], gallery: ['写', 'Gallery'], sponsors: ['援', 'Sponsors'], mediaPartners: ['報', 'Media Partners'],
  brochure: ['冊', 'Brochure'], 'school-of-engineering': ['工', 'Engineering'], 'school-of-science': ['理', 'Science'],
  'school-of-management': ['経', 'Management'], 'school-of-arts-and-commerce': ['芸', 'Arts & Commerce'], 'school-of-law': ['法', 'Law'],
};
const CLOSE_MS = 650, OPEN_MS = 1500;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * Page transition: a wall of fire rises and swallows the page; the torii stands in the embers while the next
 * page loads; then the dragon sweeps across breathing fire, burning the cover away, and we pass through the gate.
 */
export default function FireDragonTransition({ phase, onClosed, onOpened, targetPageRef }: {
  phase: Phase; onClosed?: () => void; onOpened?: () => void; percentageLoaded?: number; targetPageRef: RefObject<string | null>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const fireCv = useRef<HTMLCanvasElement>(null);
  const dragonCv = useRef<HTMLCanvasElement>(null);
  const glCv = useRef<HTMLCanvasElement>(null);
  const state = useRef({ phase, start: performance.now(), elapsed: 0, done: false });
  const cb = useRef({ onClosed, onOpened });
  cb.current = { onClosed, onOpened };
  const key = (targetPageRef.current ?? '').split('?')[0].replace(/^\/|\/$/g, '');
  const [kanji, label] = TITLES[key] ?? ['道', 'SUPRAGNA'];

  useEffect(() => {
    state.current = { phase, start: performance.now(), elapsed: 0, done: false };
    root.current?.setAttribute('data-phase', phase);
  }, [phase]);

  useEffect(() => {
    const fc = fireCv.current!, dc = dragonCv.current!;
    const ctx = dc.getContext('2d')!;
    const d3 = Dragon3D.tryFor(glCv.current!);
    let vw = 0, vh = 0, dpr = 1, W = 66, body = 0;
    let flight: ReturnType<typeof transitionFlight> | null = null;
    let prepared = false;
    let breath = new Breath();
    const resize = () => {
      const width = dc.clientWidth, height = dc.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.5 : 2);
      if (width <= 0 || height <= 0 || (width === vw && height === vh && ratio === dpr)) return;
      vw = width; vh = height; dpr = ratio;
      fc.width = Math.max(1, Math.round(vw * 0.5)); fc.height = Math.max(1, Math.round(vh * 0.5));
      dc.width = Math.round(vw * dpr); dc.height = Math.round(vh * dpr);
      d3?.resize(vw, vh, Math.min(dpr, 1.5));
      W = vw <= 760 ? mobileTransitionWidth(vw) : Math.max(66, Math.min(144, vw * 0.095));
      body = d3?.lengthFor(W) ?? W * 16;
      flight = transitionFlight(vw, vh, body, W * 3);
      root.current?.setAttribute('data-flight-ready', vw <= 760 && !prepared ? 'false' : 'true');
      breath = new Breath();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(dc);
    const fire = createFire(fc);
    if (!fire) root.current?.classList.add('no-gl');
    const t0 = performance.now();
    let last = t0, raf = 0;

    const frame = (now: number) => {
      const st = state.current;
      const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000);
      const phone = vw <= 760;
      if (phone && !prepared && flight && (st.phase === 'waiting' || st.phase === 'opening')) {
        if (d3?.ready) {
          // Upload/compile the exact model outside the viewport, behind the fire cover.
          d3.setSpine(flight.path.spine(flight.start - body, flight.start, W * 0.22).map(p => ({ ...p, z: 0 })));
          d3.render();
          prepared = true;
        } else if (!d3 || ['failed', 'lost', 'unavailable'].includes(glCv.current?.dataset.dragonState ?? '')) prepared = true;
        if (prepared) root.current?.setAttribute('data-flight-ready', 'true');
        last = performance.now();
        raf = requestAnimationFrame(frame);
        // Closing/fire rendering must still run while an uncached model downloads.
        if (prepared || st.phase === 'opening') return;
        cancelAnimationFrame(raf);
      }
      if (phone && st.phase === 'opening') st.elapsed += mobileFlightStep(now - last);
      last = now;
      const x = st.phase === 'closing' ? Math.min(1, (now - st.start) / CLOSE_MS) : st.phase === 'opening' ? Math.min(1, (phone ? st.elapsed : now - st.start) / OPEN_MS) : 1;
      if (phone && st.phase === 'opening') {
        root.current?.setAttribute('data-flight-progress', x.toFixed(3));
        root.current?.style.setProperty('--flight-progress', String(x));
      }
      const h = st.phase === 'closing' ? -0.3 + ease(x) * 1.8 : 1.5;
      let wipe = -1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (st.phase === 'opening' && flight) {
        const { path, start, end } = flight;
        // The tail must reach the off-screen exit before the page can change.
        // Ease into the crossing and carry speed through the visible section.
        const progress = x + 0.28 * x * (1 - x) * (2 * x - 1);
        const head = start + progress * (end - start);
        const spine = path.spine(head - body, head, W * 0.22);
        const hx = spine[spine.length - 1].x;
        wipe = hx / vw - 0.04;
        d3?.setSpine(spine.map(p => ({ ...p, z: 0 })));
        d3?.render();
        const mouth = d3?.mouth(W) ?? null;
        breath.update(dt, t, mouth, W, 'fire');
        breath.draw(ctx, mouth, W);
      }
      fire?.draw(t, h, wipe);
      if (!fire && root.current) root.current.style.clipPath = wipe > -0.5 ? `inset(0 0 0 ${Math.max(0, wipe * 100)}%)` : '';
      if (x >= 1 && !st.done) {
        st.done = true;
        if (st.phase === 'closing') cb.current.onClosed?.();
        if (st.phase === 'opening') { if (d3) { d3.visible = false; d3.render(); } cb.current.onOpened?.(); return; }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); fire?.dispose(); d3?.release(); };
  }, []);

  return (
    <div ref={root} className="tx" data-phase={phase} aria-hidden="true">
      <canvas ref={fireCv} className="tx-fire" />
      <div className="tx-gate">
        <img src="/images/torii.svg" alt="" className="tx-torii" />
        <p className="tx-label"><span className="kanji">{kanji}</span> {label}</p>
      </div>
      <canvas ref={glCv} className="tx-dragon" />
      <canvas ref={dragonCv} className="tx-dragon" />
    </div>
  );
}
