import PageMetadata from '../../site/PageMetadata';
import PageShell from '../../site/PageShell';
import { useGo, siteHref } from '../../site/nav';

export default function ComingSoon() {
  const go = useGo();
  return (
    <PageShell kanji="迷" eyebrow="Page not found" title={<>This path <span className="gold">ends here</span></>}
      lede="The page you asked for doesn’t exist, or hasn’t opened yet.">
      <PageMetadata><title>Not found | SUPRAGNA 2K27</title><meta name="robots" content="noindex" /></PageMetadata>
      <section className="sp-section" style={{ paddingTop: 0 }}>
        <div className="wrap h-actions">
          <a className="btn" href={siteHref('/')} onClick={go('/')}>Back to home</a>
          <a className="btn ghost" href={siteHref('/events')} onClick={go('/events')}>See all events</a>
        </div>
      </section>
    </PageShell>
  );
}
