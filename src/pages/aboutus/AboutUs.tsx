import { POSTER_CENTRAL_EVENTS } from '../../data/posterCentralEvents';
import PageMetadata from '../../site/PageMetadata';
import PageShell from '../../site/PageShell';
import AboutDragon from '../../dragon/AboutDragon';
import { Committee, SchoolsPath } from '../../site/Sections';
import { useGo, siteHref } from '../../site/nav';
import { FEST } from '../../data/festival';
import '../inner.css';

export default function AboutUs() {
  const go = useGo();
  return (
    <PageShell className="about-page" kanji="志" eyebrow="About the festival" title={<>Talent, creativity <span className="gold">&amp; innovation</span></>}
      lede={`SUPRAGNA 2K27 is the central-level festival of ${FEST.institution}, ${FEST.institutionNote}. It runs on ${FEST.dates}.`}>
      <PageMetadata>
        <title>About | SUPRAGNA 2K27</title>
        <meta name="description" content="About SUPRAGNA 2K27, the central-level festival of Siddhartha Academy of Higher Education, Vijayawada, on 19 & 20 February 2027." />
      </PageMetadata>
      <AboutDragon />
      <section className="sp-section">
        <span className="h-anchor about-intro-flight" data-dragon="-1" data-dragon-hero aria-hidden="true" />
        <span className="h-anchor about-intro-flight" data-dragon="0" data-dragon-gutter aria-hidden="true" />
        <div className="wrap in-split about-flight-copy">
          <div className="sec-head">
            <span className="eyebrow">How it works</span>
            <h2 className="h-lg">One campus, <span className="gold">two days</span></h2>
          </div>
          <div className="in-prose">
            <p>Six central events bring students together: {new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(POSTER_CENTRAL_EVENTS.map(({ event }) => event.name))}. Check each event’s eligibility before registering.</p>
            <p>Alongside them, each of the five schools runs its own central-level competitions: Engineering, Science, Management, Arts &amp; Commerce, and Law.</p>
            <p>Registration is per person: Rs. 300 for one day or Rs. 500 for both days.</p>
            <div className="h-actions">
              <a className="btn" href={siteHref('/register')} onClick={go('/register')}>Register now</a>
              <a className="btn ghost" href={siteHref('/events')} onClick={go('/events')}>See all events</a>
            </div>
          </div>
        </div>
      </section>
      <section className="sp-section">
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow both">The five schools</span>
            <h2 className="h-lg">Central level <span className="gold">competitions</span></h2>
          </div>
          <SchoolsPath anchorFrom={1} />
        </div>
      </section>
      <section className="sp-section about-committee">
        {[0.25, 0.55, 0.88].map((progress, i) => <span key={progress} className="h-anchor" data-dragon={6 + i} data-dragon-committee={progress} aria-hidden="true" />)}
        <span className="h-anchor" data-dragon="9" data-dragon-footer aria-hidden="true" />
        <div className="wrap">
          <div className="sec-head center">
            <span className="eyebrow both">Organising committee</span>
            <h2 className="h-lg">Patrons <span className="gold">&amp; committee</span></h2>
          </div>
          <Committee />
        </div>
      </section>
    </PageShell>
  );
}
