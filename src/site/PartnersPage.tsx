import PageMetadata from './PageMetadata';
import PageShell from './PageShell';
import { useGo, siteHref } from './nav';
import '../pages/inner.css';

// ponytail: the old pages listed invented company names; partners show as "to be announced" until real logos arrive.
export default function PartnersPage({ kind }: { kind: 'sponsors' | 'media' }) {
  const go = useGo();
  const sponsors = kind === 'sponsors';
  const tiers = sponsors ? [['Title Partner', 1], ['Associate Partners', 2], ['Event Partners', 4]] as const : [['Media Partners', 4], ['Outreach Partners', 4]] as const;
  return (
    <PageShell kanji={sponsors ? '援' : '報'} eyebrow={sponsors ? 'Sponsors' : 'Media partners'}
      title={sponsors ? <>Partners <span className="gold">of the festival</span></> : <>Media <span className="gold">partners</span></>}
      lede="Partners for SUPRAGNA 2K27 will be announced here. Want your brand in front of the whole campus for two days?">
      <PageMetadata><title>{`${sponsors ? 'Sponsors' : 'Media Partners'} | SUPRAGNA 2K27`}</title></PageMetadata>
      <section className="sp-section pt">
        <div className="wrap">
          {tiers.map(([label, count]) => (
            <div key={label} className="pt-tier">
              <span className="tag">{label}</span>
              <ul className={`pt-row n${count}`}>
                {Array.from({ length: count }, (_, k) => (
                  <li key={k} className="frame pt-slot"><span className="kanji" aria-hidden="true">{sponsors ? '援' : '報'}</span><span className="fineprint">To be announced</span></li>
                ))}
              </ul>
            </div>
          ))}
          <div className="pt-cta">
            <p className="h-md">Partner with SUPRAGNA 2K27</p>
            {sponsors
              ? <a className="btn" href={siteHref('/register?for=sponsorship')} onClick={go('/register?for=sponsorship')}>Sponsor the festival <span className="arrow" aria-hidden="true">→</span></a>
              : <a className="btn" href={siteHref('/contact')} onClick={go('/contact')}>Contact the team <span className="arrow" aria-hidden="true">→</span></a>}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
