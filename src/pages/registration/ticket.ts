/** Download an explicitly unverified payment summary. This cannot issue an admission pass. */

import { UPI_ID } from '../../data/payment.ts';

export type TicketData = { reference: string; name: string; college: string; pass: string; valid: string; fee: number };

/** SVG path ("M x y h1 v1 h-1 z" per dark module) for a viewBox of 0 0 N N. */
export function qrPath(m: boolean[][]): string {
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
  return d;
}

export function wrap(ctx: Pick<CanvasRenderingContext2D, 'measureText'>, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (ctx.measureText(word).width > max) {
      if (line) { lines.push(line); line = ''; }
      for (const character of word) {
        if (line && ctx.measureText(line + character).width > max) { lines.push(line); line = ''; }
        line += character;
      }
      continue;
    }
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
  const W = 1080, P = 80;
  const head = '"Oswald", "Arial Narrow", sans-serif';
  const body = '"Ibarra Real Nova", Georgia, serif';
  const cv = document.createElement('canvas');
  cv.width = W;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');

  // Measure first so long names and references fit within the summary.
  ctx.font = `700 92px ${head}`;
  const nameLines = wrap(ctx, t.name.toUpperCase(), W - P * 2 - 120);
  ctx.font = `36px ${body}`;
  const collegeLines = wrap(ctx, t.college, W - P * 2);
  const H = 330 + nameLines.length * 96 + collegeLines.length * 46 + 24 + 70 + 4 * 70 + 280;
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
  ctx.fillStyle = '#f3d27a'; ctx.font = `600 30px ${head}`;
  ctx.fillText('PAYMENT SUMMARY · UNVERIFIED', P, 210);

  let y = 330;
  ctx.fillStyle = '#f4e6cc'; ctx.font = `700 92px ${head}`;
  for (const l of nameLines) { ctx.fillText(l, P, y); y += 96; }
  ctx.fillStyle = '#bfa98c'; ctx.font = `36px ${body}`;
  for (const l of collegeLines) { ctx.fillText(l, P, y); y += 46; }

  y += 24;
  ctx.fillStyle = 'rgba(217,164,65,0.5)'; ctx.fillRect(P, y, W - P * 2, 2);
  y += 70;
  const rows: [string, string][] = [['Access', 'Subject to event eligibility'], ['Pass', t.pass], ['Fee', `Rs. ${t.fee}/-`], ['Reference', t.reference]];
  for (const [k, v] of rows) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#bfa98c'; ctx.font = `500 26px ${head}`; ctx.fillText(k.toUpperCase(), P, y);
    if (k === 'Reference') {
      ctx.fillStyle = '#f4e6cc'; ctx.font = '26px monospace'; ctx.fillText(v, P, y + 42);
      y += 100;
      continue;
    }
    ctx.textAlign = 'right'; ctx.fillStyle = k === 'Fee' ? '#f3d27a' : '#f4e6cc'; ctx.font = `600 38px ${head}`; ctx.fillText(v, W - P, y);
    y += 70;
  }

  ctx.textAlign = 'center'; ctx.fillStyle = '#bfa98c'; ctx.font = `500 24px ${head}`;
  ctx.fillText('PAYMENT NOT VERIFIED · NOT VALID FOR ENTRY', W / 2, y + 45);
  ctx.font = `22px ${body}`;
  ctx.fillText(`Pay Rs. ${t.fee} by UPI to ${UPI_ID}.`, W / 2, y + 90);
  ctx.fillText(`Use reference: ${t.reference}`, W / 2, y + 125);
  ctx.fillText('An organiser must check the actual bank credit and full amount before entry.', W / 2, y + 160);

  const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/png'));
  if (!blob) throw new Error('Could not create the ticket image');
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: `${t.reference}-payment-summary.png` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
