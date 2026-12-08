import { useEffect, useRef, type RefObject } from 'react';
import { prepareMobileTransition, playbackFrame } from './mobilePlayback';
import { Breath } from '../dragon/breath';
import './transition.css';
import { TITLES } from './titles';

type Phase = 'idle' | 'closing' | 'waiting' | 'opening';
/** Exact rig playback avoids live model upload, skinning and PMREM during phone navigation. */
export default function MobileTransition({ phase, onClosed, onOpened, onFailure, targetPageRef }: {
  phase: Phase; onFailure?: () => void; onClosed?: () => void; onOpened?: () => void; targetPageRef: RefObject<string | null>;
}) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), fireCanvas = useRef<HTMLCanvasElement>(null);
  const callbacks = useRef({ onClosed, onOpened, onFailure }); callbacks.current = { onClosed, onOpened, onFailure };
  const state = useRef({ phase, start: performance.now(), done: false });
  useEffect(() => { state.current = { phase, start: performance.now(), done: false }; }, [phase]);
  useEffect(() => {
    const cv = canvas.current!, fc = fireCanvas.current!, ctx = cv.getContext('2d');
    let width = 0, height = 0, raf = 0, last = performance.now(), disposed = false;
    let warmed = false, generation = 0, aspect = '';
    const fireContext = fc.getContext('2d');
    if (!ctx || !fireContext) {
      root.current?.classList.add('no-gl');
      const tick = (now: number) => {
        const st = state.current;
        if (!st.done && now - st.start >= (st.phase === 'closing' ? 650 : 1500)) {
          st.done = true;
          if (st.phase === 'closing') callbacks.current.onClosed?.();
          if (st.phase === 'opening') callbacks.current.onOpened?.();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
    let playback: Awaited<ReturnType<typeof prepareMobileTransition>> | undefined;
    const resize = () => {
      width = cv.clientWidth; height = cv.clientHeight;
      const nextAspect = width > height ? 'landscape' : 'portrait';
      if (nextAspect !== aspect) {
        aspect = nextAspect; const request = ++generation; playback = undefined; warmed = false;
        void prepareMobileTransition(nextAspect).then(result => {
          if (!disposed && request === generation) { playback = result; root.current?.classList.remove('no-gl'); if (root.current) root.current.style.clipPath = ''; }
        }).catch(() => { if (!disposed && request === generation) root.current?.classList.add('no-gl'); });
      }
      if (cv.width !== width) cv.width = width;
      if (cv.height !== height) cv.height = height;
      fc.width = Math.max(1, Math.round(width * 0.25)); fc.height = Math.max(1, Math.round(height * 0.25));
    };
    resize(); const observer = new ResizeObserver(resize); observer.observe(cv);
    let breath: Breath | undefined;
    try { breath = new Breath(); } catch { /* Fire artwork still plays if particle sprites cannot initialize. */ }
    const frame = (now: number) => {
      try {
      const st = state.current, dt = Math.min(.05, (now - last) / 1000); last = now;
      // Wall time prevents a slow frame from stretching the crossing into a multi-second pause.
      const x = Math.min(1, Math.max(0, (now - st.start) / (st.phase === 'closing' ? 650 : 1500)));
      ctx.clearRect(0, 0, width, height);
      if (playback && !warmed && st.phase !== 'opening') {
        // Upload the small raster layer during the cover, never on the first flight frame.
        ctx.save(); ctx.globalAlpha = .001; ctx.drawImage(playback.image, 0, 0, 1, 1); ctx.restore();
        warmed = true;
      }
      if (st.phase === 'opening') {
        root.current?.style.setProperty('--flight-progress', String(x));
        root.current?.setAttribute('data-flight-progress', x.toFixed(3));
        if (playback) {
          const { sheet, image } = playback, index = playbackFrame(x, sheet.frames.length), sample = sheet.frames[index];
          const scale = width / sheet.width;
          const top = height * .52 + (sheet.top / sheet.ratio - sheet.height * .52) * scale;
          ctx.drawImage(image, index % sheet.columns * sheet.frameWidth, Math.floor(index / sheet.columns) * sheet.frameHeight,
            sheet.frameWidth, sheet.frameHeight, 0, top, width, sheet.frameHeight / sheet.ratio * scale);
          const m = sample.mouth;
          const mouth = m ? { ...m, x: m.x * scale, y: height * .52 + (m.y - sheet.height * .52) * scale, k: m.k * scale } : null;
          breath?.update(dt, now / 1000, mouth, width * .08, 'fire'); breath?.draw(ctx, mouth, width * .08);
        }
      }
      if (playback) {
        const { sheet, fireImage } = playback, f = sheet.fire;
        const index = st.phase === 'closing' ? playbackFrame(x, f.closing)
          : st.phase === 'opening' ? f.closing + f.waiting + playbackFrame(x, f.opening)
          : f.closing + Math.floor(now / (1000 / 30)) % f.waiting;
        fireContext.clearRect(0, 0, fc.width, fc.height);
        fireContext.drawImage(fireImage, index % f.columns * f.width, Math.floor(index / f.columns) * f.height,
          f.width, f.height, 0, 0, fc.width, fc.height);
      } else if (root.current && st.phase === 'opening') root.current.style.clipPath = `inset(0 0 0 ${x * 100}%)`;
      if (x === 1 && !st.done) {
        st.done = true;
        if (st.phase === 'closing') callbacks.current.onClosed?.();
        if (st.phase === 'opening') { callbacks.current.onOpened?.(); return; }
      }
      } catch { callbacks.current.onFailure?.(); playback = undefined; root.current?.classList.add('no-gl');
        const st = state.current;
        if (!st.done) { st.done = true; if (st.phase === 'closing') callbacks.current.onClosed?.(); if (st.phase === 'opening') callbacks.current.onOpened?.(); }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { disposed = true; cancelAnimationFrame(raf); observer.disconnect(); };
  }, []);
  const key = (targetPageRef.current ?? '').split('?')[0].replace(/^\/|\/$/g, '');
  const [kanji, label] = TITLES[key] ?? ['道', 'SUPRAGNA'];
  return <div ref={root} className="tx tx-mobile" data-phase={phase} aria-hidden="true">
    <canvas ref={fireCanvas} className="tx-fire" />
    <div className="tx-gate"><img src={`${import.meta.env.BASE_URL}images/torii.svg`} alt="" className="tx-torii" /><p className="tx-label"><span className="kanji">{kanji}</span> {label}</p></div>
    <canvas ref={canvas} className="tx-dragon" data-mobile-playback="true" />
  </div>;
}
