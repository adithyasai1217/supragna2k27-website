import { FaFacebookF, FaInstagram, FaXTwitter } from 'react-icons/fa6';
import { FEST, SOCIALS } from '../data/festival';
import { NAV_LINKS, useGo, siteHref } from './nav';

export function SocialIcon({ id }: { id: string }) {
  if (id === 'instagram') return <FaInstagram aria-hidden="true" />;
  if (id === 'facebook') return <FaFacebookF aria-hidden="true" />;
  return <FaXTwitter aria-hidden="true" />;
}

export default function SiteFooter() {
  const go = useGo();
  return (
    <footer className="sp-footer">
      <div className="wrap">
        <div className="row">
          <div>
            <p className="h-md">Supragna <span className="gold">2K27</span></p>
            <p className="fineprint" style={{ marginTop: 8 }}>{FEST.dates} · {FEST.institution}, Vijayawada</p>
          </div>
          <div className="socials">
            {SOCIALS.map(s => (
              <a key={s.id} href={s.href} target="_blank" rel="noreferrer" aria-label={`${s.label} ${s.handle}`}>
                <SocialIcon id={s.id} /> {s.handle}
              </a>
            ))}
          </div>
        </div>
        <hr className="rule" style={{ margin: '32px 0 20px' }} />
        <nav className="sf-links" aria-label="Footer">
          {NAV_LINKS.map(l => <a key={l.href} href={siteHref(l.href)} onClick={go(l.href)}>{l.label}</a>)}
        </nav>
      </div>
    </footer>
  );
}
