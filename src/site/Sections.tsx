import { useContext, useRef, useState, type CSSProperties } from 'react';
import { CENTRAL_EVENTS, COMMITTEE, SCHOOLS } from '../data/festival';
import { useGo, siteHref } from './nav';
import '../home/home.css';
import EventDetails from '../components/EventDetails';
import { navContext } from '../navigationContext';

export function CentralEventsGrid() {
  const go = useGo();
  const { goToPage } = useContext(navContext);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<(typeof CENTRAL_EVENTS)[number] | null>(null);
  const openEvent = (event: (typeof CENTRAL_EVENTS)[number]) => { setSelected(event); dialog.current?.showModal(); };
  return (
    <>
    <ul className="ce-grid">
      {CENTRAL_EVENTS.map((e, i) => {
        const href = `/register?school=central&event=${e.id}`;
        return (
          <li key={e.id} className={i === 4 ? 'ce-wide' : undefined}>
            <a className="frame ce-card" href={siteHref(href)} aria-haspopup={e.sourceDocument ? 'dialog' : undefined} onClick={event => {
              if (e.sourceDocument && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); openEvent(e); }
              else go(href)(event);
            }}>
              <span className="kanji ce-kanji" aria-hidden="true">{e.kanji}</span>
              <span className="ce-num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="h-md">{e.name}</h3>
              <p>{e.about}</p>
              <span className="ce-go">{e.sourceDocument ? 'Rules & details' : 'Register'} <span aria-hidden="true">→</span></span>
            </a>
          </li>
        );
      })}
    </ul>
    <dialog ref={dialog} className="sc-dialog" aria-label={selected ? `${selected.name} rules and details` : 'Event rules and details'} onClose={() => setSelected(null)} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      {selected && <div className="sc-dialog-in sc-central-details">
        <header className="sc-dialog-head"><div><span className="eyebrow">Central event</span><h2 className="h-lg">{selected.name}</h2></div><button className="sc-close" onClick={() => dialog.current?.close()} aria-label="Close">×</button></header>
        <EventDetails event={selected} onRegister={() => { dialog.current?.close(); goToPage?.(`/register?school=central&event=${selected.id}`); }} />
      </div>}
    </dialog>
    </>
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
