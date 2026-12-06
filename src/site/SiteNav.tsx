import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV_LINKS, useGo, siteHref } from './nav';
import { SOCIALS } from '../data/festival';
import { SocialIcon } from './SiteFooter';
import './site.css';

const BAR_LINKS = ['/events', '/aboutus', '/gallery', '/contact'];

export default function SiteNav() {
  const go = useGo();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const r = btn.current!.getBoundingClientRect();
    panel.current!.style.setProperty('--ox', `${r.left + r.width / 2}px`);
    panel.current!.style.setProperty('--oy', `${r.top + r.height / 2}px`);
    document.documentElement.style.overflow = 'hidden';
    panel.current!.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
      if (e.key !== 'Tab') return;
      const controls = [btn.current!, ...panel.current!.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const index = controls.indexOf(document.activeElement as HTMLElement);
      if (index < 0 || (!e.shiftKey && index === controls.length - 1) || (e.shiftKey && index === 0)) {
        e.preventDefault();
        controls[e.shiftKey ? controls.length - 1 : 0].focus();
      }
    };
    window.addEventListener('keydown', esc);
    return () => { document.documentElement.style.overflow = ''; window.removeEventListener('keydown', esc); };
  }, [open]);

  const link = (href: string) => (e: MouseEvent) => { setOpen(false); go(href)(e); };

  return (
    <>
      <header className={`sn ${solid ? 'is-solid' : ''}`}>
        <div className="sn-in">
          <a href={siteHref('/')} className="sn-crest" onClick={link('/')} aria-label="SUPRAGNA 2K27 home">
            <span className="sn-word">SUPRAGNA</span>
            <span className="sn-year">2K27</span>
          </a>
          <nav className="sn-links" aria-label="Primary">
            {NAV_LINKS.filter(l => BAR_LINKS.includes(l.href)).map(l => (
              <a key={l.href} href={siteHref(l.href)} onClick={link(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>{l.label}</a>
            ))}
          </nav>
          <a href={siteHref('/register')} className="btn sn-reg" onClick={link('/register')}>Register</a>
          <button ref={btn} className="sn-menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="sn-panel" onClick={() => setOpen(o => !o)}>
            <span className="sn-menu-lines" aria-hidden="true"><i /><i /></span>
            <span className="sn-menu-label">{open ? 'Close' : 'Menu'}</span>
          </button>
        </div>
      </header>

      <div id="sn-panel" ref={panel} className={`sn-panel ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open}>
        <div className="sn-panel-sun" aria-hidden="true" />
        <div className="wrap sn-panel-in">
          <ol className="sn-list">
            {[...NAV_LINKS, { href: '/register', label: 'Register', kanji: '登' }].map((l, i) => (
              <li key={l.href} style={{ '--i': i } as CSSProperties}>
                <a href={siteHref(l.href)} onClick={link(l.href)} aria-current={pathname === l.href ? 'page' : undefined}>
                  <span className="kanji" aria-hidden="true">{l.kanji}</span>
                  <span className="sn-list-label">{l.label}</span>
                </a>
              </li>
            ))}
          </ol>
          <div className="sn-panel-foot">
            <p className="fineprint">19 &amp; 20 February 2027 · Vijayawada</p>
            <div className="socials">
              {SOCIALS.map(s => (
                <a key={s.id} href={s.href} target="_blank" rel="noreferrer"><SocialIcon id={s.id} /> {s.handle}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
