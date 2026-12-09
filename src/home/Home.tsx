import { preloadDragonBytes } from '../dragon/modelBytes';
import { phoneTransition, prepareMobileTransition } from '../transition/mobilePlayback';
import { canonicalUrl } from '../site/publicUrl';
import { POSTER_CENTRAL_EVENTS } from '../data/posterCentralEvents';
import PageMetadata from '../site/PageMetadata';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import bgMusic from '/sounds/bg-music2.mp3';
import DragonTrail from '../dragon/LazyDragonTrail';
import SiteNav from '../site/SiteNav';
import { useGo, siteHref } from '../site/nav';
import SiteFooter from '../site/SiteFooter';
import { Countdown, SakuraBranch } from '../site/Ornaments';
import { CentralEventsGrid, Committee, SchoolsPath } from '../site/Sections';
import { SakuraCanvas } from '../components/SakuraCanvas';
import { FEES, FEST } from '../data/festival';
import './home.css';
import Intro from '../intro/Intro';

let introDone = false; // ponytail: once per page load; storage is banned by scripts/check.mjs

export default function Home() {
  useEffect(() => {
    let cancelled = false;
    const logo = document.querySelector<HTMLImageElement>('.h-crest img');
    // Critical branding wins the connection; heavy static bytes never gate React or Enter.
    void (logo?.decode().catch(() => {}) ?? Promise.resolve()).then(() => {
      if (!cancelled) void preloadDragonBytes().catch(() => {});
    });
    return () => { cancelled = true; };
  }, []);
  const go = useGo();
  const inApp = !!(useLocation().state as { startAnimation?: boolean } | null)?.startAnimation;
  const [intro, setIntro] = useState(!introDone && !inApp);
  const [entering, setEntering] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  const toggleMusic = (force?: boolean) => {
    const a = audio.current;
    if (!a) return;
    const on = force ?? a.paused;
    if (on) a.play().then(() => setPlaying(true)).catch(() => {});
    else { a.pause(); setPlaying(false); }
  };

  return (
    <>
      <PageMetadata>
        <title>SUPRAGNA 2K27 | 19 & 20 February 2027 | Siddhartha Academy of Higher Education</title>
        <meta name="description" content="SUPRAGNA 2K27, the central-level festival of Siddhartha Academy of Higher Education, Vijayawada. 19 & 20 February 2027. Six central events and competitions across five schools." />
      </PageMetadata>
      {intro && (
          <Intro onEnter={() => {
            setEntering(true);
            introDone = true; toggleMusic(true);
            if (phoneTransition()) void prepareMobileTransition().catch(() => {});
            // Begin loading during the gate exit, never animate a hidden dragon behind the intro.
            void preloadDragonBytes().catch(() => {});
          }} onDone={() => setIntro(false)} />
      )}
      <div inert={intro} style={intro && !entering ? { visibility: 'hidden' } : undefined}>
      <audio ref={el => { audio.current = el; if (el) el.volume = 0.2; }} src={bgMusic} preload="none" loop />
      <div className="sp-ground" aria-hidden="true" />
      <SakuraCanvas paused={intro && !entering} />
      {!intro && <DragonTrail />}
      <SiteNav />

      <main className="sp-page home" id="main" tabIndex={-1}>
        {/* HERO */}
        <section className="h-hero" itemScope itemType="https://schema.org/Event">
          <meta itemProp="name" content="SUPRAGNA 2K27" />
          <meta itemProp="startDate" content="2027-02-19" />
          <meta itemProp="endDate" content="2027-02-20" />
          <meta itemProp="location" content="Siddhartha Academy of Higher Education, Vijayawada" />
          <meta itemProp="url" content={canonicalUrl()} />
          <div className="sun h-hero-sun" aria-hidden="true" />
          <SakuraBranch className="h-branch" />
          <span className="h-dragon-rest" data-dragon="0" aria-hidden="true" />
          <div className="wrap h-hero-in" data-enter>
            <p className="eyebrow">Siddhartha Academy of Higher Education presents</p>
            <h1 className="h-crest">
              <img src="/images/japanese-v2/logo.webp"
                srcSet={`${siteHref('/images/japanese-v2/logo-620.webp')} 620w, ${siteHref('/images/japanese-v2/logo.webp')} 1774w`}
                sizes="(max-width: 760px) min(620px, calc(100vw - 40px)), (max-width: 1265px) 49vw, 620px"
                width={1774} height={887} alt="SUPRAGNA 2K27" fetchPriority="high" />
            </h1>
            <div className="h-date">
              <span>19<sup>th</sup> &amp; 20<sup>th</sup> February 2027</span>
              <span className="tag">A Central Level Event</span>
            </div>
            <Countdown to={FEST.startsAt} />
            <div className="h-actions">
              <a className="btn" href={siteHref('/register')} onClick={go('/register')}>Register now <span className="arrow" aria-hidden="true">→</span></a>
              <a className="btn ghost" href={siteHref('/events')} onClick={go('/events')}>See all events</a>
            </div>
          </div>
          <span className="h-scroll fineprint" aria-hidden="true">Scroll · follow the dragon</span>
        </section>

        {/* ABOUT */}
        <section className="sp-section h-about">
          <span className="h-anchor h-anchor-l" data-dragon="1" aria-hidden="true" />
          <div className="wrap h-about-grid">
            <div className="sec-head">
              <span className="eyebrow">志 · The festival</span>
              <h2 className="h-lg">Talent, creativity <span className="gold">&amp; innovation</span></h2>
            </div>
            <div>
              <p className="lede">
                SUPRAGNA 2K27 is the central-level festival of {FEST.institution} ({FEST.institutionNote}).
                For two days the whole campus competes: six central events with event-specific eligibility, and a full slate of
                competitions run by each of the five schools.
              </p>
              <dl className="h-stats">
                <div><dt>Days</dt><dd>2</dd></div>
                <div><dt>Schools</dt><dd>5</dd></div>
                <div><dt>Central events</dt><dd>{POSTER_CENTRAL_EVENTS.length}</dd></div>
              </dl>
            </div>
          </div>
        </section>

        {/* CENTRAL EVENTS */}
        <section className="sp-section h-central" aria-labelledby="central-h">
          <div className="wrap">
            <div className="sec-head">
              <span className="eyebrow">祭 · Updated event lineup</span>
              <h2 id="central-h" className="h-lg">Central <span className="gold">events</span></h2>
              <p className="fineprint">Six central events · Explore school competitions below</p>
            </div>
            <CentralEventsGrid compact />
          </div>
        </section>

        {/* FIVE SCHOOLS */}
        <section className="sp-section h-schools" aria-labelledby="schools-h">
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow both">学 · Five schools</span>
              <h2 id="schools-h" className="h-lg">Central level <span className="gold">competitions</span></h2>
              <p className="lede">Every school runs its own competitions. Pick a medallion to see its departments and events.</p>
            </div>
            <SchoolsPath anchorFrom={3} />
          </div>
        </section>

        {/* FEES */}
        <section className="sp-section h-fees" aria-labelledby="fees-h">
          <span className="h-anchor h-anchor-r" data-dragon="8" aria-hidden="true" />
          <div className="wrap h-fees-grid">
            <div className="sec-head">
              <span className="eyebrow">登 · Registration</span>
              <h2 id="fees-h" className="h-lg">One pass, <span className="gold">every event</span></h2>
              <p className="lede">The fee is per person. A pass covers the central events and the school competitions on the days it is valid.</p>
            </div>
            <div className="fee-cards">
              {FEES.map(f => (
                <div key={f.id} className="frame fee">
                  <span className="fineprint">For {f.label.toLowerCase()}</span>
                  <p className="fee-price"><small>Rs.</small>{f.price}<small>/-</small></p>
                  <a className="btn" href={siteHref(`/register?pass=${f.id}`)} onClick={go(`/register?pass=${f.id}`)}>Get the {f.label.toLowerCase()} pass</a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COMMITTEE */}
        <section className="sp-section h-committee" aria-labelledby="committee-h">
          <div className="wrap">
            <div className="sec-head center">
              <span className="eyebrow both">縁 · Organising committee</span>
              <h2 id="committee-h" className="h-lg">Patrons <span className="gold">&amp; committee</span></h2>
            </div>
            <Committee anchor={9} />
          </div>
        </section>
      </main>
      <SiteFooter />
      <button className="h-sound" onClick={() => toggleMusic()} aria-pressed={playing} aria-label={playing ? 'Mute music' : 'Play music'}>
        <span className="h-sound-bars" aria-hidden="true"><i /><i /><i /></span>
        <span className="fineprint">{playing ? 'Sound on' : 'Sound off'}</span>
      </button>
      </div>
    </>
  );
}
