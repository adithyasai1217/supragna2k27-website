import { useMemo, useState, type ReactNode } from 'react';
import { BANK, UPI_ID, UPI_LINK, UPI_QR } from '../../data/payment';
import { qrPath } from './ticket';
import { paymentQrMatrix, registrationUpiLink } from '../../data/upiRequest';

function Copy({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="pay-copy" aria-label={`Copy ${label}`}
      onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }).catch(() => {})}>
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

/** Matching QR/app requests: per-summary fee/reference for registration, original bank QR for sponsorship. */
export function UpiCard({ title, children, payment }: { title: string; children?: ReactNode; payment?: { passId: string; reference: string } }) {
  const link = useMemo(() => payment ? registrationUpiLink(payment.passId, payment.reference) : UPI_LINK, [payment]);
  const matrix = useMemo(() => payment ? paymentQrMatrix(link) : UPI_QR, [link, payment]);
  const Q = matrix.length;
  const path = useMemo(() => qrPath(matrix), [matrix]);
  return (
    <div className="frame pay-card">
      <span className="tag">{title}</span>
      <div className="pay-body">
        <svg className="pay-qr" viewBox={`-4 -4 ${Q + 8} ${Q + 8}`} role="img" aria-label={`UPI QR code for ${UPI_ID}`} shapeRendering="crispEdges">
          <rect x="-4" y="-4" width={Q + 8} height={Q + 8} fill="#fff" />
          <path d={path} fill="#000" />
        </svg>
        <div className="pay-info">
          <p className="fineprint">Scan with any UPI app</p>
          <p className="pay-id">{UPI_ID} <Copy value={UPI_ID} label="UPI ID" /></p>
          {children}
          <a className="btn pay-app" href={link}>Open UPI app</a>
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
