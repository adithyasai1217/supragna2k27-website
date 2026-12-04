import { useEffect, useState } from 'react';

// Five-petal sakura blossom.
function Blossom({ x, y, r, rot = 0, o = 1 }: { x: number; y: number; r: number; rot?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      {[0, 72, 144, 216, 288].map(a => (
        <path key={a} transform={`rotate(${a})`} d={`M0 0 C ${-r * 0.55} ${-r * 0.5} ${-r * 0.45} ${-r * 1.05} 0 ${-r * 0.92} C ${r * 0.45} ${-r * 1.05} ${r * 0.55} ${-r * 0.5} 0 0Z`} fill="#f4b4c4" stroke="#d27891" strokeWidth={r * 0.06} />
      ))}
      <circle r={r * 0.22} fill="#b3121f" />
    </g>
  );
}

const BLOOMS: [number, number, number, number][] = [
  [120, 70, 18, 10], [168, 98, 14, 40], [205, 60, 16, -20], [250, 112, 20, 5], [300, 80, 13, 30],
  [338, 140, 17, -10], [392, 120, 12, 50], [430, 168, 19, 15], [470, 140, 13, -35], [520, 200, 16, 20],
  [60, 120, 12, 0], [278, 160, 11, 60], [560, 230, 12, 10], [150, 150, 10, 25], [365, 92, 10, 0],
];

/** Sakura branch reaching in from the top-left corner (poster motif). */
export function SakuraBranch({ className, flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 600 280" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M-10 20 C 90 60 170 70 260 110 S 420 150 470 175 S 560 220 600 240" fill="none" stroke="#2a0d0c" strokeWidth="11" strokeLinecap="round" />
      <path d="M140 70 C 180 40 210 30 240 20 M300 125 C 330 100 350 90 380 70 M420 160 C 430 190 440 210 470 225" fill="none" stroke="#2a0d0c" strokeWidth="5" strokeLinecap="round" />
      {BLOOMS.map(([x, y, r, rot], i) => <Blossom key={i} x={x} y={y} r={r} rot={rot} o={i % 4 === 3 ? 0.75 : 1} />)}
    </svg>
  );
}

/** Live countdown to a date. */
export function Countdown({ to }: { to: Date }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const ms = to.getTime() - now;
  if (ms <= 0) return <p className="cd-live">The festival is live</p>;
  const parts = [
    ['Days', Math.floor(ms / 864e5)],
    ['Hours', Math.floor(ms / 36e5) % 24],
    ['Minutes', Math.floor(ms / 6e4) % 60],
    ['Seconds', Math.floor(ms / 1e3) % 60],
  ] as const;
  return (
    <div className="cd" role="timer" aria-label={`${parts[0][1]} days to go`}>
      {parts.map(([label, v]) => (
        <div key={label} className="cd-cell">
          <span className="cd-num">{String(v).padStart(2, '0')}</span>
          <span className="cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
