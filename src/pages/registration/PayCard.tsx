import { useState, type ReactNode } from 'react';
import { BANK, UPI_ID, UPI_LINK, UPI_QR } from '../../data/payment';
import { qrPath } from './ticket';

const UPI_PATH = qrPath(UPI_QR);
const Q = UPI_QR.length;

function Copy({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="pay-copy" aria-label={`Copy ${label}`}
      onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }).catch(() => {})}>
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

/** The bank's UPI QR (scannable), the UPI ID, and on phones a button that opens the UPI app with the same payment link. */
export function UpiCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="frame pay-card">
      <span className="tag">{title}</span>
      <div className="pay-body">
        <svg className="pay-qr" viewBox={`-4 -4 ${Q + 8} ${Q + 8}`} role="img" aria-label={`UPI QR code for ${UPI_ID}`} shapeRendering="crispEdges">
          <rect x="-4" y="-4" width={Q + 8} height={Q + 8} fill="#fff" />
          <path d={UPI_PATH} fill="#000" />
        </svg>
        <div className="pay-info">
          <p className="fineprint">Scan with any UPI app</p>
          <p className="pay-id">{UPI_ID} <Copy value={UPI_ID} label="UPI ID" /></p>
          {children}
          <a className="btn pay-app" href={UPI_LINK}>Open UPI app</a>
        </div>
      </div>
    </div>
  );
}

export function BankDetails() {
  return (
    <div className="frame pay-card">
      <span className="tag">Bank transfer</span>
      <dl className="pay-bank">
        {BANK.map(r => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.value}{r.copy && <Copy value={r.value} label={r.label} />}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
