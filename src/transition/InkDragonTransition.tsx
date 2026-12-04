import { useEffect, useRef, type RefObject } from 'react';
import { drawDragon, type Pt } from '../dragon/draw';
import { Path } from '../dragon/path';
import './transition.css';

type Phase = 'idle' | 'closing' | 'waiting' | 'opening';

const TITLES: Record<string, [string, string]> = {
  '': ['家', 'Home'], events: ['祭', 'Events'], schools: ['学', 'Schools'], aboutus: ['志', 'About'], contact: ['便', 'Contact'],
  register: ['登', 'Register'], gallery: ['写', 'Gallery'], sponsors: ['援', 'Sponsors'], mediaPartners: ['報', 'Media Partners'],
  brochure: ['冊', 'Brochure'], 'school-of-engineering': ['工', 'Engineering'], 'school-of-science': ['理', 'Science'],
  'school-of-management': ['経', 'Management'], 'school-of-arts-and-commerce': ['芸', 'Arts & Commerce'], 'school-of-law': ['法', 'Law'],
};
const CLOSE_MS = 950, OPEN_MS = 950;
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * "Sumi sweep": the dragon flies a three-pass serpentine across the screen and its trail is a giant
 * ink-brush stroke that paints over the old page. While the next page loads its kanji sits in a red sun.
 * Opening: the dragon runs the same path again and sweeps the ink away behind it.
 */
export default function InkDragonTransition({ phase, onClosed, onOpened, targetPageRef }: {
  phase: Phase; onClosed?: () => void; onOpened?: () => void; percentageLoaded?: number; targetPageRef: RefObject<string | null>;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const memo = useRef({ roll: 1 });
  const key = (targetPageRef.current ?? '').split('?')[0].replace(/^\/|\/$/g, '');
  const [kanji, label] = TITLES[key] ?? ['道', 'SUPRAGNA'];

  useEffect(() => {
    if (phase !== 'closing' && phase !== 'opening') return;
    const c = cv.current!;
    const ctx = c.getContext('2d')!;
    const vw = c.clientWidth, vh = c.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, vw < 700 ? 1.5 : 2);
    c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr);
    const path = new Path([
      { x: -0.4 * vw, y: 0.2 * vh }, { x: 0.5 * vw, y: 0.12 * vh }, { x: 1.18 * vw, y: 0.24 * vh },
      { x: 1.1 * vw, y: 0.47 * vh }, { x: 0.5 * vw, y: 0.5 * vh }, { x: -0.12 * vw, y: 0.56 * vh },
      { x: -0.1 * vw, y: 0.8 * vh }, { x: 0.5 * vw, y: 0.86 * vh }, { x: 1.5 * vw, y: 0.84 * vh },
    ], 30);
    const SW = vh * 0.44, W = Math.max(30, Math.min(64, vw * 0.045)), body = Math.max(vw * 0.9, 600);
    const total = path.length;
    // pre-sample the ink path with normals for the dry-brush edges
    const N = 360;
    const pts: { p: Pt; nx: number; ny: number; s: number }[] = [];
    for (let i = 0; i <= N; i++) {
      const s = (total * i) / N, p = path.at(s), q = path.at(s + 2);
      const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
      pts.push({ p, nx: -dy / l, ny: dx / l, s });
    }
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bristles = Array.from({ length: 16 }, (_, k) => {
      const side = k % 2 ? 1 : -1, gold = k === 5 || k === 10;
      return {
        d: side * (SW / 2 + (gold ? -SW * 0.04 : 1 + rnd() * 10)), w: gold ? 2 : 1.5 + rnd() * 4, a: 0.35 + rnd() * 0.5, gold,
        dash: gold ? [2 + rnd() * 6, 30 + rnd() * 60, 1, 14 + rnd() * 30] : [8 + rnd() * 70, 3 + rnd() * 22, 4 + rnd() * 30, 2 + rnd() * 12],
      };
    });
    const strokeRange = (a: number, b: number) => {
      if (b <= a) return;
      const sel = pts.filter(o => o.s >= a && o.s <= b);
      if (sel.length < 2) return;
      const line = (d: number) => {
        ctx.beginPath();
        sel.forEach((o, i) => { const x = o.p.x + o.nx * d, y = o.p.y + o.ny * d; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.stroke();
      };
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1a0809'; ctx.lineWidth = SW; line(0);
      ctx.strokeStyle = 'rgba(58, 14, 18, 0.55)'; ctx.lineWidth = SW * 0.5; line(-SW * 0.12);
      ctx.strokeStyle = 'rgba(86, 19, 25, 0.35)'; ctx.lineWidth = SW * 0.18; line(-SW * 0.2);
      // dry-brush bristles feathering both edges, plus a few gold-leaf flecks
      ctx.lineCap = 'butt';
      for (const b of bristles) {
        ctx.strokeStyle = b.gold ? 'rgba(243, 210, 122, 0.5)' : `rgba(26, 8, 9, ${b.a})`;
        ctx.lineWidth = b.w;
        ctx.setLineDash(b.dash);
        line(b.d);
      }
      ctx.setLineDash([]);
    };

    let raf = 0;
    const t0 = performance.now();
    const closing = phase === 'closing';
    if (card.current) card.current.dataset.show = closing ? 'false' : 'true';
    const frame = (now: number) => {
      const x = Math.min(1, (now - t0) / (closing ? CLOSE_MS : OPEN_MS));
      const e = ease(x);
      const head = e * (total + body * 0.75);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      if (closing) strokeRange(0, head - W * 0.6);
      else { if (x > 0.08 && card.current) card.current.dataset.show = 'false'; strokeRange(head + W * 0.4, total); }
      const t = (now - t0) / 1000;
      const spine = path.spine(head - body, head, W * 0.22);
      // extend past the path end so the dragon can leave the screen
      if (head > total) {
        const last = path.at(total), prev = path.at(total - 5);
        const dx = (last.x - prev.x) / 5, dy = (last.y - prev.y) / 5;
        for (let i = 0; i < spine.length; i++) {
          const s = head - body + (body * i) / (spine.length - 1);
          if (s > total) spine[i] = { x: last.x + dx * (s - total), y: last.y + dy * (s - total) };
        }
      }
      drawDragon(ctx, spine, W, t, null, memo.current, 0.15);
      if (x < 1) raf = requestAnimationFrame(frame);
      else if (closing) { if (card.current) card.current.dataset.show = 'true'; onClosed?.(); }
      else { ctx.clearRect(0, 0, vw, vh); onOpened?.(); }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  return (
    <div className="tx" aria-hidden="true">
      <canvas ref={cv} className="tx-canvas" />
      <div ref={card} className="tx-card" data-show="false">
        <div className="tx-sun"><span className="kanji">{kanji}</span></div>
        <p className="tx-label">{label}</p>
      </div>
    </div>
  );
}
