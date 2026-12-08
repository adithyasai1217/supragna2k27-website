import PageMetadata from '../../site/PageMetadata';
import PageShell from '../../site/PageShell';
import { useGo, siteHref } from '../../site/nav';

/** Registration is temporarily closed, including direct event/pass/query links. */
export default function RegistrationComingSoon() {
  const go = useGo();
  return <PageShell kanji="登" eyebrow="Registration"
    title={<>Registration<br /><span className="gold">Coming Soon</span></>}
    lede="Registration for SUPRAGNA 2K27 is not open yet. Please check back here for updates.">
    <PageMetadata><title>Registration Coming Soon | SUPRAGNA 2K27</title></PageMetadata>
    <section className="sp-section" style={{ paddingTop: 0 }}>
      <div className="wrap"><div className="rule" aria-hidden="true" />
        <div className="h-actions" style={{ marginTop: 12 }}>
          <a className="btn" href={siteHref('/')} onClick={go('/')}>Back to home</a>
          <a className="btn ghost" href={siteHref('/events')} onClick={go('/events')}>See all events</a>
        </div>
      </div>
    </section>
  </PageShell>;
}
