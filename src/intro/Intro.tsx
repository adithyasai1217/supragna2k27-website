import { useEffect, useRef, useState } from 'react';
import { createIntroStage } from './stage';
import './intro.css';

/**
 * Intro: the crimson sun rises behind the torii (no dragon here). Enter: we fly through the gate.
 */
export default function Intro({ onEnter, onDone }: { onEnter: () => void; onDone: () => void }) {
  const gl = useRef<HTMLCanvasElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const leaveAt = useRef(0);
  const redraw = useRef(() => {});
  const doneTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    btn.current?.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const canvas = gl.current!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, disposed = false;
    const start = performance.now();
    const frame = (now: number) => {
      raf = 0;
      if (disposed || document.hidden) return;
      const time = motion.matches ? 2 : (now - start) / 1000;
      const out = leaveAt.current ? Math.min(1, (now - leaveAt.current) / 1300) : 0;
      try { stage?.draw(time, out, motion.matches); }
      catch { canvas.parentElement?.classList.add('in-no-gl'); return; }
      // Once the sun and gate settle, only resize, preference changes or Enter need a frame.
      if ((!motion.matches && time < 1.8) || (leaveAt.current && out < 1)) kick();
    };
    const kick = () => { if (!raf && !disposed) raf = requestAnimationFrame(frame); };
    const stage = createIntroStage(canvas, kick);
    if (!stage) canvas.parentElement?.classList.add('in-no-gl');
    redraw.current = kick;
    const observer = new ResizeObserver(kick);
    observer.observe(canvas);
    motion.addEventListener('change', kick);
    document.addEventListener('visibilitychange', kick);
    kick();
    return () => {
      disposed = true; cancelAnimationFrame(raf);
      window.clearTimeout(doneTimer.current);
      observer.disconnect(); stage?.dispose(); redraw.current = () => {};
      motion.removeEventListener('change', kick);
      document.removeEventListener('visibilitychange', kick);
    };
  }, []);

  const enter = () => {
    if (leaving) return;
    onEnter();
    leaveAt.current = performance.now();
    setLeaving(true);
    redraw.current();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    doneTimer.current = window.setTimeout(onDone, reduce ? 300 : 1500);
  };

  return (
    <div className={`in ${leaving ? 'is-leaving' : ''}`} role="dialog" aria-modal="true" aria-label="SUPRAGNA 2K27">
      <canvas ref={gl} className="in-canvas" aria-hidden="true" />
      <p className="in-vertical kanji" aria-hidden="true">スプラグナ 二〇二七</p>
      <div className="in-copy">
        <p className="eyebrow both">Siddhartha Academy of Higher Education</p>
        <p className="in-title">SUPRAGNA <span className="gold-text">2K27</span></p>
        <p className="in-date">19 &amp; 20 February 2027 · Vijayawada</p>
        <button ref={btn} className="in-seal" onClick={enter}>
          <span className="kanji" aria-hidden="true">入</span>
          <span>Enter</span>
        </button>
      </div>
    </div>
  );
}
