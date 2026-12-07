import type { ReactNode } from 'react';
import SiteNav from './SiteNav';
import SiteFooter from './SiteFooter';

/** Shared frame for inner pages: nav, kanji title band, content, footer. */
export default function PageShell({ kanji, eyebrow, title, lede, children, className = '' }: {
  kanji: string; eyebrow: string; title: ReactNode; lede?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <>
      <div className="sp-ground" aria-hidden="true" />
      <SiteNav />
      <main className={`sp-page ${className}`} id="main" tabIndex={-1}>
        <header className="page-band">
          <span className="ghost-kanji" aria-hidden="true">{kanji}</span>
          <div className="wrap" data-enter style={{ display: 'grid', gap: 20, position: 'relative' }}>
            <span className="eyebrow">{eyebrow}</span>
            <h1 className="h-xl">{title}</h1>
            {lede && <p className="lede">{lede}</p>}
          </div>
        </header>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
