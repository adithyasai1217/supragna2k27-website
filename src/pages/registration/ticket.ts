/**
 * Ticket download + QR. The QR is a DUMMY: it looks like a QR (finder and timing patterns) and is unique per
 * reference, but it does not scan. ponytail: swap qrMatrix() for a real encoder of a signed payload once the
 * pass pipeline exists; everything else (SVG path, PNG drawing) keeps working on the same boolean matrix.
 */

import { UPI_ID } from '../../data/payment';

export type TicketData = { reference: string; name: string; college: string; pass: string; valid: string; fee: number };

const N = 25; // QR version 2 grid size

export function qrMatrix(seed: string): boolean[][] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };

  const m = Array.from({ length: N }, () => Array.from({ length: N }, () => rand() < 0.5));
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const y = r0 + r, x = c0 + c;
      if (y < 0 || x < 0 || y >= N || x >= N) continue;
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      m[y][x] = ring !== 2 && ring !== 4; // dark 7×7 ring, light ring, dark 3×3 core, light separator
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = i % 2 === 0; // timing patterns
  return m;
}

/** SVG path ("M x y h1 v1 h-1 z" per dark module) for a viewBox of 0 0 N N. */
export function qrPath(m: boolean[][]): string {
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
  return d;
}

export const QR_SIZE = N;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max || !line) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the ticket to a 1080px-wide PNG (height grows with long names) and downloads it. */
export async function downloadTicket(t: TicketData): Promise<void> {
  await document.fonts?.ready;
  const W = 1080, P = 80, cell = 16, box = (N + 4) * cell;
  const head = '"Oswald", "Arial Narrow", sans-serif';
  const body = '"Ibarra Real Nova", Georgia, serif';
  const cv = document.createElement('canvas');
  cv.width = W;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');

  // measure first so the QR never overlaps the text
  ctx.font = `700 92px ${head}`;
  const nameLines = wrap(ctx, t.name.toUpperCase(), W - P * 2 - 120).slice(0, 3);
  ctx.font = `36px ${body}`;
  const collegeLines = wrap(ctx, t.college, W - P * 2).slice(0, 2);
  const H = 330 + nameLines.length * 96 + collegeLines.length * 46 + 24 + 70 + 4 * 70 + 10 + box + 180;
  cv.height = H; // resets the context state, nothing is drawn yet

  const bg = ctx.createLinearGradient(0, 0, W * 0.6, H);
  bg.addColorStop(0, '#3a0e12'); bg.addColorStop(0.7, '#170809');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // sun + kanji, clipped to the ticket like the on-page preview
  const sun = ctx.createRadialGradient(W - 90, 130, 10, W - 40, 170, 260);
  sun.addColorStop(0, '#e2392f'); sun.addColorStop(0.5, '#b3121f'); sun.addColorStop(1, '#6d0b12');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(W - 40, 170, 250, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0d0506'; ctx.font = `120px ${body}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('登', W - 110, 210);

  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.strokeStyle = 'rgba(243,210,122,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(40, 40, W - 80, H - 80);

  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#bfa98c'; ctx.font = `500 30px ${head}`;
  ctx.fillText(`SUPRAGNA 2K27 · ${t.valid}`.toUpperCase(), P, 140);

  let y = 330;
  ctx.fillStyle = '#f4e6cc'; ctx.font = `700 92px ${head}`;
  for (const l of nameLines) { ctx.fillText(l, P, y); y += 96; }
  ctx.fillStyle = '#bfa98c'; ctx.font = `36px ${body}`;
  for (const l of collegeLines) { ctx.fillText(l, P, y); y += 46; }

  y += 24;
  ctx.fillStyle = 'rgba(217,164,65,0.5)'; ctx.fillRect(P, y, W - P * 2, 2);
  y += 70;
  const rows: [string, string][] = [['Access', 'All events'], ['Pass', t.pass], ['Fee', `Rs. ${t.fee}/-`], ['Reference', t.reference]];
  for (const [k, v] of rows) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#bfa98c'; ctx.font = `500 26px ${head}`; ctx.fillText(k.toUpperCase(), P, y);
    ctx.textAlign = 'right'; ctx.fillStyle = k === 'Fee' ? '#f3d27a' : '#f4e6cc'; ctx.font = `600 38px ${head}`; ctx.fillText(v, W - P, y);
    y += 70;
  }

  // QR on a cream card (quiet zone of 2 modules)
  const m = qrMatrix(t.reference);
  const qx = (W - box) / 2, qy = y + 10;
  ctx.fillStyle = '#f4e6cc'; ctx.fillRect(qx, qy, box, box);
  ctx.fillStyle = '#0d0506';
  m.forEach((row, r) => row.forEach((on, c) => { if (on) ctx.fillRect(qx + (c + 2) * cell, qy + (r + 2) * cell, cell, cell); }));
  ctx.textAlign = 'center'; ctx.fillStyle = '#bfa98c'; ctx.font = `500 24px ${head}`;
  ctx.fillText('PAYMENT NOT VERIFIED · NOT VALID FOR ENTRY', W / 2, qy + box + 56);
  ctx.font = `22px ${body}`;
  ctx.fillText(`Pay Rs. ${t.fee} by UPI to ${UPI_ID} with ${t.reference} in the note.`, W / 2, qy + box + 100);

  const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/png'));
  if (!blob) throw new Error('Could not create the ticket image');
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `${t.reference}.png` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
