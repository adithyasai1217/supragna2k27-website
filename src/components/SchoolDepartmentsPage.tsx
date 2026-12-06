import PageMetadata from '../site/PageMetadata';
import { useMemo, useRef, useState } from 'react';
import type { CompetitionEvent, DepartmentItem } from '../data/engineeringDepartments';
import type { SchoolId, SchoolPageConfig } from '../data/schoolsData';
import { SCHOOLS } from '../data/festival';
import PageShell from '../site/PageShell';
import { useGo, siteHref } from '../site/nav';
import './school.css';

export interface SchoolPageProps {
  onBackToSchools?: () => void;
  onNavigateHome?: () => void;
  onNavigateSchools?: () => void;
  onNavigateSchool?: (schoolId: SchoolId) => void;
  onOpenRegister?: () => void;
  onSelectEvent?: (event: CompetitionEvent, dept: DepartmentItem) => void;
}

// ponytail: prize pools, mentors and student-lead phones in src/data are unconfirmed, so they are not shown.
export function SchoolDepartmentsPage({ config, onSelectEvent, onOpenRegister }: SchoolPageProps & { config: SchoolPageConfig }) {
  const go = useGo();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const [dept, setDept] = useState<DepartmentItem | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const school = SCHOOLS.find(s => s.id === config.id)!;
  const total = config.departments.reduce((n, d) => n + d.events.length, 0);

  const list = useMemo(() => {
    const match = config.filterTabs.find(t => t.id === tab)?.matchIds;
    const needle = q.trim().toLowerCase();
    return config.departments
      .filter(d => !match || match.includes(d.id))
      .filter(d => !needle || [d.name, d.code, d.domain, ...d.events.map(e => e.name)].some(x => x.toLowerCase().includes(needle)))
      .sort((a, b) => a.alphabeticalOrder - b.alphabeticalOrder);
  }, [config, q, tab]);

  const open = (d: DepartmentItem) => { setDept(d); dlg.current?.showModal(); };

  return (
    <PageShell
      kanji={school.kanji}
      eyebrow="Central level competitions"
      title={<>{config.name.replace(config.shortName, '')}<span className="gold">{config.shortName}</span></>}
      lede={`${config.departments.length} ${config.departments.length === 1 ? 'department' : 'departments'} · ${total} competitions · 19 & 20 February 2027`}
    >
      <PageMetadata><title>{`${config.name} | SUPRAGNA 2K27`}</title></PageMetadata>
      <section className="sp-section sc-body">
        <div className="wrap">
          <div className="sc-tools">
            <label className="sc-search">
              <span className="fineprint">Search</span>
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={config.searchPlaceholder} />
            </label>
            {config.filterTabs.length > 1 && (
              <div className="sc-tabs" role="group" aria-label="Filter departments">
                {config.filterTabs.map(t => (
                  <button key={t.id} className="chip" aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
                ))}
              </div>
            )}
          </div>

          {list.length ? (
            <ul className="sc-grid">
              {list.map(d => (
                <li key={d.id}>
                  <button className="frame sc-card" onClick={() => open(d)}>
                    <span className="kanji sc-jp" aria-hidden="true">{d.japaneseName}</span>
                    <span className="sc-code">{d.code}</span>
                    <span className="h-md sc-name">{d.name}</span>
                    <span className="sc-domain">{d.domain}</span>
                    <span className="sc-events">
                      {d.events.slice(0, 4).map(e => <span key={e.id}>{e.name}</span>)}
                    </span>
                    <span className="ce-go">{d.events.length} competitions <span aria-hidden="true">→</span></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="frame sc-empty">
              <p className="h-md">Nothing matches “{q}”</p>
              <button className="btn ghost" onClick={() => { setQ(''); setTab('all'); }}>Clear the search</button>
            </div>
          )}

          <nav className="sc-switch" aria-label="Other schools">
            <span className="eyebrow">Other schools</span>
            <div>
              {SCHOOLS.map(s => (
                <a key={s.id} href={siteHref(s.route)} onClick={go(s.route)} aria-current={s.id === config.id ? 'page' : undefined}>
                  <span className="kanji" aria-hidden="true">{s.kanji}</span>{s.name}
                </a>
              ))}
            </div>
            <a className="btn" href={siteHref(`/register?school=${config.id}`)} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; if (onOpenRegister) { e.preventDefault(); onOpenRegister(); } }}>Register for {config.shortName}</a>
          </nav>
        </div>
      </section>

      <dialog ref={dlg} className="sc-dialog" onClose={() => setDept(null)} onClick={e => { if (e.target === dlg.current) dlg.current.close(); }}>
        {dept && (
          <div className="sc-dialog-in">
            <header className="sc-dialog-head">
              <div>
                <span className="eyebrow">{dept.code} · {config.name}</span>
                <h2 className="h-lg">{dept.name}</h2>
                <p className="lede">{dept.description}</p>
              </div>
              <button className="sc-close" onClick={() => dlg.current?.close()} aria-label="Close">×</button>
            </header>
            <ol className="sc-ev">
              {dept.events.map((e, i) => (
                <li key={e.id} className="frame">
                  <div className="sc-ev-top">
                    <span className="ce-num">{String(i + 1).padStart(2, '0')} · {e.category}</span>
                    <h3 className="h-md">{e.name}</h3>
                    <p className="sc-tag">{e.tagline}</p>
                  </div>
                  <p>{e.about}</p>
                  <dl className="sc-facts">
                    <div><dt>When</dt><dd>{e.schedule}</dd></div>
                    <div><dt>Where</dt><dd>{e.venue}</dd></div>
                    <div><dt>Team</dt><dd>{e.teamSize}</dd></div>
                  </dl>
                  {e.rules.length > 0 && <ul className="sc-rules">{e.rules.map(r => <li key={r}>{r}</li>)}</ul>}
                  <button className="btn" onClick={() => { dlg.current?.close(); onSelectEvent?.(e, dept); }}>Register for {e.name}</button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </dialog>
    </PageShell>
  );
}
