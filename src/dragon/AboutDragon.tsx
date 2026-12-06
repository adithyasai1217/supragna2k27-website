import { useEffect, useRef } from 'react';
import { Dragon3D, loadDragon } from './dragon3d';
import './aboutDragon.css';

/** A contained, quieter portrait of the dragon, separate from the About copy. */
export default function AboutDragon() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const dragon = Dragon3D.for(canvas);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, disposed = false, onScreen = true;
    const layout = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      dragon.resize(w, h, Math.min(devicePixelRatio || 1, 1.5));
      const width = Math.min(42, w * 0.058, h * 0.145);
      const length = dragon.lengthFor(width);
      dragon.setSpine(Array.from({ length: 65 }, (_, i) => {
        const u = i / 64;
        return { x: (w - length) / 2 - length * 0.08 + u * length, y: h * 0.58 + Math.sin(u * Math.PI * 2) * h * 0.09, z: 0 };
      }), width);
    };
    const frame = () => {
      raf = 0;
      if (disposed) return;
      if (onScreen) { dragon.visible = true; dragon.render(); }
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && !disposed) raf = requestAnimationFrame(frame); };
    const resize = new ResizeObserver(() => { layout(); kick(); });
    resize.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; kick(); });
    visibility.observe(canvas);
    layout(); kick();
    void loadDragon().then(() => { if (!disposed) { layout(); kick(); } }).catch(() => {});
    return () => { disposed = true; cancelAnimationFrame(raf); resize.disconnect(); visibility.disconnect(); dragon.release(); };
  }, []);
  return <div className="wrap about-dragon-stage" aria-hidden="true"><canvas ref={ref} /></div>;
}
