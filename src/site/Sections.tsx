import type { CSSProperties } from 'react';
import { CENTRAL_EVENTS, COMMITTEE, SCHOOLS } from '../data/festival';
import { useGo, siteHref } from './nav';
import '../home/home.css';

export function CentralEventsGrid() {
  const go = useGo();
  return (
    <ul className="ce-grid">
      {CENTRAL_EVENTS.map((e, i) => {
        const href = `/register?school=central&event=${e.id}`;
        return (
          <li key={e.id} className={i === 4 ? 'ce-wide' : undefined}>
            <a className="frame ce-card" href={siteHref(href)} onClick={go(href)}>
              <span className="kanji ce-kanji" aria-hidden="true">{e.kanji}</span>
              <span className="ce-num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="h-md">{e.name}</h3>
              <p>{e.about}</p>
              <span className="ce-go">Register <span aria-hidden="true">→</span></span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** The five gold medallions in a poster-style wave. `anchorFrom` feeds the dragon path. */
export function SchoolsPath({ anchorFrom }: { anchorFrom: number }) {
  const go = useGo();
  return (
    <ol className="sch-path">
      {SCHOOLS.map((s, i) => (
        <li key={s.id} style={{ '--i': i } as CSSProperties}>
          <a className="medallion" href={siteHref(s.route)} onClick={go(s.route)} data-dragon={anchorFrom + i}>
            <span className="kanji" aria-hidden="true">{s.kanji}</span>
            <small>School of</small>
            <b>{s.name}</b>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** Patrons and organising committee, exactly as on the poster. */
export function Committee({ anchor }: { anchor?: number }) {
  return (
    <div className="cm">
        <div className="cm-chief" data-dragon={anchor}>
          <span className="tag">Chief Patron</span>
          <p className="cm-name">{COMMITTEE.chiefPatron.name}</p>
          <p className="cm-role">{COMMITTEE.chiefPatron.role}</p>
        </div>
        <div className="cm-block">
          <span className="tag">Patrons</span>
          <ul className="cm-grid four">
            {COMMITTEE.patrons.map(p => <li key={p.name}><p className="cm-name">{p.name}</p><p className="cm-role">{p.role}</p></li>)}
          </ul>
        </div>
        <div className="cm-split">
          <div className="cm-block">
            <span className="tag">Convener</span>
            <p className="cm-name">{COMMITTEE.convener.name}</p><p className="cm-role">{COMMITTEE.convener.role}</p>
            <span className="tag" style={{ marginTop: 28 }}>Co-Convener</span>
            <p className="cm-name">{COMMITTEE.coConvener.name}</p><p className="cm-role">{COMMITTEE.coConvener.role}</p>
          </div>
          <div className="cm-block">
            <span className="tag">Central Coordinators</span>
            <ul className="cm-grid">
              {COMMITTEE.coordinators.map(p => <li key={p.name}><p className="cm-name">{p.name}</p><p className="cm-role">{p.role}</p></li>)}
            </ul>
          </div>
        </div>
    </div>
  );
}
