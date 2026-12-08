import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { NAV_LINKS, useGo, siteHref } from './nav';
import './site.css';

const LINKS = [...NAV_LINKS, { href: '/register', label: 'Register', kanji: '登' }];

export default function SiteNav() {
  const go = useGo(true);
  const goDirect = useGo();
  const { pathname } = useLocation();
  const activePath = pathname.replace(/\/+$/, '') || '/';
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`sn ${solid ? 'is-solid' : ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="sn-in">
        <a href={siteHref('/')} className="sn-crest" onClick={goDirect('/')} aria-label="SUPRAGNA 2K27 home">
          <span className="sn-word">SUPRAGNA</span>
          <span className="sn-year">2K27</span>
        </a>
        <nav className="sn-direct" aria-label="Primary">
          {LINKS.map(link => (
            <a key={link.href} href={siteHref(link.href)} onClick={go(link.href)} aria-current={activePath === link.href ? 'page' : undefined}>
              <span className="kanji" aria-hidden="true">{link.kanji}</span>
              <span>{link.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
