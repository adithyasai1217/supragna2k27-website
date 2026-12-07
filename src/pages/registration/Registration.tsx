import PageMetadata from '../../site/PageMetadata';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiPhone } from 'react-icons/fi';
import PageShell from '../../site/PageShell';
import { FEES } from '../../data/festival';
import { SPONSOR_PHONE } from '../../data/payment';
import { generatePassReference, isValidMobileNumber } from '../../data/registrationConfig';
import { registrationContext } from '../../data/registrationContext';
import { downloadTicket } from './ticket';
import { BankDetails, UpiCard } from './PayCard';
import './register.css';

type PassId = (typeof FEES)[number]['id'];

const EMPTY = { name: '', email: '', college: '', roll: '', mobile: '' };
type Field = keyof typeof EMPTY | 'day';

/**
 * Registration and sponsorship (?for=sponsorship). There is no backend (scripts/check.mjs forbids one), so the pass
 * is built on the device and payment goes straight to the institution's UPI / bank account.
 * A pass covers every event on its day(s), so there is no event picker.
 */
export default function Registration() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const sponsor = params.get('for') === 'sponsorship';
  const context = useMemo(() => registrationContext(params), [params]);
  const setMode = (s: boolean) => navigate(s ? '/register?for=sponsorship' : '/register', { replace: true });

  const [pass, setPass] = useState<PassId>(params.get('pass') === '1-day' ? '1-day' : '2-days');
  const requestedPass = params.get('pass') === '1-day' ? '1-day' : '2-days';
  const [day, setDay] = useState('');
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dl, setDl] = useState<'idle' | 'busy' | 'failed'>('idle');
  const [referenceError, setReferenceError] = useState('');
  const summary = useRef<HTMLDivElement>(null);
  const paymentReference = useRef<string | null>(null);
  useEffect(() => { setPass(requestedPass); setDone(null); }, [requestedPass]);
  useEffect(() => { if (done) summary.current?.focus(); }, [done]);

  const fee = FEES.find(x => x.id === pass)!;
  const valid = pass === '1-day' ? day || 'One day' : '19 & 20 February 2027';

  const download = () => {
    if (!done) return;
    setDl('busy');
    downloadTicket({ reference: done, name: f.name.trim(), college: f.college.trim(), pass: fee.label, valid, fee: fee.price })
      .then(() => setDl('idle'), () => setDl('failed'));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (done) return;
    setReferenceError('');
    const next: Partial<Record<Field, string>> = {};
    if (pass === '1-day' && !day) next.day = 'Choose which day your pass is for.';
    if (f.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) next.email = 'Enter a valid email address.';
    if (!f.college.trim()) next.college = 'Enter your college or institution.';
    if (!f.roll.trim()) next.roll = 'Enter your roll or registration number.';
    if (!isValidMobileNumber(f.mobile)) next.mobile = 'Enter a 10-digit Indian mobile number.';
    setErr(next);
    if (Object.keys(next).length) {
      document.getElementById(`rg-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    // ponytail: 'central' only picks the CEN prefix; the pass is not tied to any track.
    try {
      paymentReference.current ??= generatePassReference('central');
      setDone(paymentReference.current);
    }
    catch (failure) { setReferenceError(failure instanceof Error ? failure.message : 'Could not securely create the payment reference. Please try again.'); }
  };

  const field = (k: keyof typeof EMPTY, label: string, type = 'text', extra: Record<string, string> = {}) => (
    <div className="rg-field">
      <label htmlFor={`rg-${k}`}>{label}</label>
      <input id={`rg-${k}`} type={type} value={f[k]} required maxLength={k === 'mobile' ? 20 : k === 'email' ? 254 : 160} aria-invalid={!!err[k]} aria-describedby={err[k] ? `rg-${k}-e` : undefined}
        onChange={e => setF({ ...f, [k]: e.target.value })} {...extra} />
      {err[k] && <p id={`rg-${k}-e`} className="rg-err">{err[k]}</p>}
    </div>
  );

  const registration = (
    <div className="wrap rg-grid">
      <div className="rg-main">
        {context.name && <p className="fineprint">Event of interest: <strong>{context.name}</strong>. This summary does not reserve a place; check the event’s eligibility and rules.</p>}
        {context.invalid && <p className="rg-err" role="alert">The event link is not recognised. This is a general festival payment summary; confirm your event with an organiser before paying.</p>}
        {done ? (
          <div ref={summary} className="frame rg-done" role="status" tabIndex={-1} style={{ scrollMarginTop: 'calc(var(--nav-h) + 20px)' }}>
            <span className="tag">Payment summary ready</span>
            <p className="fineprint">Payment not verified · organiser confirmation required for entry.</p>
            <h2 className="rg-reference">{done}</h2>
            <p className="lede">
              Pay Rs. {fee.price} by UPI below and put <strong>{done}</strong> in the payment note. Your details aren’t sent
              from this site, so show this summary and the UPI transaction reference to an organiser for bank verification.
            </p>
            <p className="fineprint">Already paid? Keep your original reference and UPI transaction ID. Ask an organiser before changing your pass or paying again.</p>
            <div className="rg-actions no-print">
              <button className="btn" onClick={download} disabled={dl === 'busy'}>{dl === 'busy' ? 'Preparing…' : 'Download summary'}</button>
              <button className="btn ghost" onClick={() => window.print()}>Print</button>
              <button className="btn ghost" onClick={() => navigator.clipboard?.writeText(done).then(() => setCopied(true)).catch(() => {})}>{copied ? 'Copied' : 'Copy reference'}</button>
              <button className="btn ghost" onClick={() => { setDone(null); setCopied(false); setDl('idle'); }}>Edit details</button>
            </div>
            {dl === 'failed' && <p className="rg-err" role="alert">The summary could not be downloaded. Use Print instead.</p>}
          </div>
        ) : (
          <form className="rg-form no-print" onSubmit={submit} noValidate>
            <fieldset>
              <legend className="eyebrow">1 · Your pass</legend>
              <div className="rg-pass" role="radiogroup" aria-label="Pass">
                {FEES.map(x => (
                  <label key={x.id} className={`rg-opt ${pass === x.id ? 'is-on' : ''}`}>
                    <input type="radio" name="pass" value={x.id} checked={pass === x.id} onChange={() => setPass(x.id)} />
                    <span className="rg-opt-label">{x.label}</span>
                    <span className="rg-opt-price">Rs. {x.price}</span>
                  </label>
                ))}
              </div>
              {pass === '1-day' && (
                <div className="rg-field">
                  <label htmlFor="rg-day">Which day?</label>
                  <select id="rg-day" value={day} onChange={e => setDay(e.target.value)} aria-invalid={!!err.day} aria-describedby={err.day ? 'rg-day-e' : undefined}>
                    <option value="">Choose a day</option>
                    <option value="Day 1 · 19 February">Day 1 · 19 February</option>
                    <option value="Day 2 · 20 February">Day 2 · 20 February</option>
                  </select>
                  {err.day && <p id="rg-day-e" className="rg-err">{err.day}</p>}
                </div>
              )}
            </fieldset>

            <fieldset>
              <legend className="eyebrow">2 · About you</legend>
              <div className="rg-two">
                {field('name', 'Full name', 'text', { autoComplete: 'name' })}
                {field('email', 'Email', 'email', { autoComplete: 'email' })}
                {field('college', 'College or institution', 'text', { autoComplete: 'organization' })}
                {field('roll', 'Roll number')}
                {field('mobile', 'Mobile number', 'tel', { autoComplete: 'tel', inputMode: 'tel' })}
              </div>
            </fieldset>
            <button className="btn rg-submit" type="submit">Create payment summary <span className="arrow" aria-hidden="true">→</span></button>
            {referenceError && <p className="rg-err" role="alert">{referenceError}</p>}
            <p className="fineprint">Nothing is sent from this form yet.</p>
          </form>
        )}

        {done ? <UpiCard title={`3 · Pay Rs. ${fee.price}`} payment={{ passId: pass, reference: done }}>
          <p className="pay-note">This QR and app link request <strong>Rs. {fee.price}</strong> with your reference. Check both in your UPI app before paying.</p>
          <p className="pay-note">An organiser must confirm the recipient, reference and exact credited amount in the bank record before entry.</p>
        </UpiCard> : <div className="frame pay-card"><span className="tag">3 · Pay by UPI</span><p>Create your summary first to get a UPI QR with the selected fee and your payment reference.</p></div>}
      </div>

      <aside className="rg-ticket" aria-label="Unverified payment summary preview">
        <div className="rg-ticket-sun" aria-hidden="true"><span className="kanji">登</span></div>
        <p className="fineprint">SUPRAGNA 2K27 · {valid}</p>
        <p className="rg-ticket-name">{f.name.trim() || 'Your name'}</p>
        <p className="rg-ticket-college">{f.college.trim() || 'Your college'}</p>
        <hr className="rule" />
        <dl>
          <div><dt>Access</dt><dd>Subject to event eligibility</dd></div>
          <div><dt>Pass</dt><dd>{fee.label}</dd></div>
          <div><dt>Fee</dt><dd className="rg-fee">Rs. {fee.price}/-</dd></div>
          {done && <div><dt>Reference</dt><dd>{done}</dd></div>}
        </dl>
        <p className="fineprint">Unverified payment summary · not valid for entry. Organiser bank verification is required.</p>
      </aside>
    </div>
  );

  const sponsorship = (
    <div className="wrap rg-grid">
      <div className="rg-main">
        <div className="frame rg-done">
          <span className="tag">Sponsorship</span>
          <h2 className="h-lg">Partner with SUPRAGNA 2K27</h2>
          <p className="lede">
            Call the sponsorship team to agree your package. Then pay by UPI or bank transfer and send the
            transaction ID to the same number.
          </p>
          <div className="rg-actions">
            <a className="btn rg-call" href={`tel:${SPONSOR_PHONE.tel}`}><FiPhone aria-hidden="true" /> Call {SPONSOR_PHONE.display}</a>
          </div>
        </div>
        <UpiCard title="Pay by UPI" />
      </div>
      <BankDetails />
    </div>
  );

  return (
    <PageShell kanji={sponsor ? '援' : '登'} eyebrow={sponsor ? 'Sponsorship' : 'Registration · per person'}
      title={sponsor ? <>Become a <span className="gold">sponsor</span></> : <>Get your <span className="gold">pass</span></>}
      lede={sponsor
        ? 'Put your brand in front of the festival. Talk to the team, then pay by UPI or bank transfer.'
        : 'Rs. 300 for one day or Rs. 500 for both days. One pass covers central events and school competitions on the days it is valid. Each event’s eligibility and team limits still apply.'}>
      <PageMetadata>
        <title>{`${sponsor ? 'Sponsorship' : 'Register'} | SUPRAGNA 2K27`}</title>
        <meta name="description" content="Register for SUPRAGNA 2K27, 19 & 20 February 2027. Rs. 300 for one day, Rs. 500 for two days. Sponsorship by UPI or bank transfer." />
      </PageMetadata>
      <section className="sp-section rg">
        <div className="wrap no-print">
          <div className="rg-switch" role="group" aria-label="Register as">
            <button type="button" aria-pressed={!sponsor} onClick={() => setMode(false)}>Registration</button>
            <button type="button" aria-pressed={sponsor} onClick={() => setMode(true)}>Sponsorship</button>
          </div>
        </div>
        {sponsor ? sponsorship : registration}
      </section>
    </PageShell>
  );
}
