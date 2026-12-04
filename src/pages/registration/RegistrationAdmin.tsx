import { useEffect, useState, type FormEvent } from 'react';
import { GoogleAuthProvider, inMemoryPersistence, onAuthStateChanged, setPersistence, signInWithPopup, signOut } from 'firebase/auth';
import PageShell from '../../site/PageShell';
import PageMetadata from '../../site/PageMetadata';
import { adminAuth } from '../../firebase/client';
import { savePaidRegistration } from '../../firebase/savePaidRegistration';
import type { PaidRegistrationInput } from '../../firebase/paidRegistration';
import './register.css';

const empty: PaidRegistrationInput = {
  name: '', email: '', college: '', roll: '', mobile: '', passId: '2-days', day: 'both', reference: '', utr: '',
};

export default function RegistrationAdmin() {
  const [access, setAccess] = useState<'checking' | 'signed-out' | 'denied' | 'admin'>('checking');
  const [identity, setIdentity] = useState('');
  const [input, setInput] = useState(empty);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(adminAuth, async user => {
      setInput(empty); setConfirmed(false); setSaved('');
      if (!user) { setAccess('signed-out'); setIdentity(''); return; }
      try {
        const token = await user.getIdTokenResult(true);
        if (active && adminAuth.currentUser?.uid === user.uid) { setIdentity(user.email ?? 'Organiser'); setAccess(token.claims.registrationAdmin === true ? 'admin' : 'denied'); }
      } catch { if (active) { setAccess('denied'); setError('Could not verify organiser access. Please sign in again.'); } }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const login = async () => {
    setBusy(true); setError('');
    try {
      await setPersistence(adminAuth, inMemoryPersistence);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(adminAuth, provider);
    } catch { setError('Sign-in could not finish. Google sign-in and this website’s domain must be enabled in Firebase Authentication.'); }
    finally { setBusy(false); }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setSaved('');
    try {
      const reference = await savePaidRegistration(input, confirmed);
      setInput(empty); setConfirmed(false); setSaved(reference);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save. Check organiser access and the database rules.'); }
    finally { setBusy(false); }
  };

  const textField = (key: 'name' | 'email' | 'college' | 'roll' | 'mobile' | 'reference' | 'utr', label: string, maxLength: number, type = 'text') => (
    <div className="rg-field">
      <label htmlFor={`admin-${key}`}>{label}</label>
      <input id={`admin-${key}`} type={type} required maxLength={maxLength} value={input[key]} disabled={busy}
        onChange={event => { setInput({ ...input, [key]: event.target.value }); setConfirmed(false); }} autoComplete="off" />
    </div>
  );

  return (
    <PageShell kanji="登" eyebrow="Organiser access" title={<>Confirm a <span className="gold">paid registration</span></>}
      lede="Save a registration only after checking the credited UPI transaction in the institution’s bank account.">
      <PageMetadata><title>Registration organiser | SUPRAGNA 2K27</title><meta name="robots" content="noindex,nofollow" /></PageMetadata>
      <section className="sp-section rg"><div className="wrap">
        {access === 'checking' && <p role="status">Checking organiser access…</p>}
        {access === 'signed-out' && <button className="btn" onClick={login} disabled={busy}>{busy ? 'Signing in…' : 'Organiser sign-in with Google'}</button>}
        {(access === 'admin' || access === 'denied') && <p>{identity} <button className="btn ghost" onClick={() => { void signOut(adminAuth).catch(() => setError('Could not sign out. Please close this tab.')); }} disabled={busy}>Sign out</button></p>}
        {access === 'denied' && <p role="alert">This account has no registration organiser access. Ask the Firebase project owner to authorise your account.</p>}
        {error && <p className="rg-err" role="alert">{error}</p>}
        {saved && <p role="status">Paid registration saved: {saved}. The same UPI transaction reference cannot be used again.</p>}
        {access === 'admin' && <form className="rg-form" onSubmit={submit}>
          <fieldset disabled={busy}><legend className="eyebrow">Student and bank-confirmed payment</legend>
            <div className="rg-two">
              {textField('name', 'Full name', 120)}
              {textField('email', 'Email', 254, 'email')}
              {textField('college', 'College or institution', 200)}
              {textField('roll', 'Roll number', 80)}
              {textField('mobile', '10-digit mobile number', 10, 'tel')}
              {textField('reference', 'Pass summary reference (SUP27-CEN-…)', 50)}
              {textField('utr', '12-digit bank UPI transaction reference', 12)}
              <div className="rg-field"><label htmlFor="admin-pass">Pass paid for</label>
                <select id="admin-pass" value={input.passId} onChange={event => {
                  const passId = event.target.value as PaidRegistrationInput['passId'];
                  setInput({ ...input, passId, day: passId === '2-days' ? 'both' : 'day-1' }); setConfirmed(false);
                }}><option value="1-day">One day · Rs. 300</option><option value="2-days">Both days · Rs. 500</option></select>
              </div>
              {input.passId === '1-day' && <div className="rg-field"><label htmlFor="admin-day">Day</label>
                <select id="admin-day" value={input.day} onChange={event => { setInput({ ...input, day: event.target.value as PaidRegistrationInput['day'] }); setConfirmed(false); }}>
                  <option value="day-1">19 February 2027</option><option value="day-2">20 February 2027</option>
                </select></div>}
            </div>
            <p>Amount to confirm: <strong>Rs. {input.passId === '1-day' ? 300 : 500}</strong>, credited in INR.</p>
            <label><input type="checkbox" checked={confirmed} required onChange={event => setConfirmed(event.target.checked)} /> I checked the reference, recipient and full credited amount in the institution’s bank account. This is not based only on a screenshot.</label>
          </fieldset>
          <button className="btn" type="submit" disabled={busy || !confirmed}>{busy ? 'Saving…' : 'Save verified paid registration'}</button>
        </form>}
      </div></section>
    </PageShell>
  );
}
