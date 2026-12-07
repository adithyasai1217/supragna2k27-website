import PageMetadata from '../site/PageMetadata';
import PageShell from '../site/PageShell';
import DragonTrail from '../dragon/LazyDragonTrail';
import { CentralEventsGrid } from '../site/Sections';
import { useGo, siteHref } from '../site/nav';
import { SCHOOLS } from '../data/festival';
import { schoolsConfigMap } from '../data/schoolsData';
import { DOCUMENT_EVENT_COUNT } from '../data/documentEvents';
import './events.css';

/** /events and /schools: central events, then each school on the dragon's path. */
export default function EventsHub() {
  const go = useGo();
  return (
    <PageShell
      kanji="祭"
      eyebrow="19 & 20 February 2027"
      title={<>Events <span className="gold">&amp; competitions</span></>}
      lede={`Explore ${DOCUMENT_EVENT_COUNT} updated competitions, grouped by school and department. Check each event’s eligibility and rules before registering.`}
    >
      <PageMetadata><title>Events & Competitions | SUPRAGNA 2K27</title></PageMetadata>
      <DragonTrail />
      <span className="ev-anchor" data-dragon="0" aria-hidden="true" />
      <section className="sp-section ev-central" aria-labelledby="ev-central-h">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Updated event lineup</span>
            <h2 id="ev-central-h" className="h-lg">Festival <span className="gold">competitions</span></h2>
          </div>
          <CentralEventsGrid />
        </div>
      </section>

      <section className="sp-section ev-schools" aria-labelledby="ev-schools-h">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Central level competitions</span>
            <h2 id="ev-schools-h" className="h-lg">Five schools, <span className="gold">one path</span></h2>
          </div>
          <ol className="ev-rows">
            {SCHOOLS.map((s, i) => {
              const cfg = schoolsConfigMap[s.id];
              const count = cfg.departments.reduce((n, d) => n + d.events.length, 0);
              return (
                <li key={s.id} className={i % 2 ? 'is-right' : undefined}>
                  <a className="medallion" href={siteHref(s.route)} onClick={go(s.route)} data-dragon={1 + i} tabIndex={-1} aria-hidden="true">
                    <span className="kanji">{s.kanji}</span>
                    <small>School of</small>
                    <b>{s.name}</b>
                  </a>
                  <div className="ev-row-copy">
                    <h3 className="h-md">School of {s.name}</h3>
                    <p className="fineprint">{cfg.departments.length} {cfg.departments.length === 1 ? 'department' : 'departments'} · {count} competitions</p>
                    <p className="ev-depts">{cfg.departments.map(d => d.code).join(' · ')}</p>
                    <a className="btn ghost" href={siteHref(s.route)} onClick={go(s.route)}>Open {s.name} <span className="arrow" aria-hidden="true">→</span></a>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </PageShell>
  );
}
