import PageMetadata from '../../site/PageMetadata';
import PageShell from '../../site/PageShell';
import { SocialIcon } from '../../site/SiteFooter';
import { COMMITTEE, SOCIALS } from '../../data/festival';
import contacts from './components/contactGallery/contacts';
import '../../home/home.css';
import '../inner.css';

// ponytail: every student contact in contacts.ts shares one phone number, so only the shared email is shown.
const EMAIL = contacts[0]?.email ?? 'contact@supragna2k27.in';

export default function ContactPage() {
  return (
    <PageShell kanji="便" eyebrow="Contact" title={<>Write <span className="gold">to us</span></>}
      lede="Questions about events, registration or partnering with the festival.">
      <PageMetadata>
        <title>Contact | SUPRAGNA 2K27</title>
        <meta name="description" content="Contact the SUPRAGNA 2K27 organising team at Siddhartha Academy of Higher Education, Vijayawada." />
      </PageMetadata>
      <section className="sp-section">
        <div className="wrap ct-grid">
          <div className="frame ct-card">
            <span className="tag">Email</span>
            <a className="ct-big" href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <span className="tag">Follow</span>
            <div className="socials">
              {SOCIALS.map(s => <a key={s.id} href={s.href} target="_blank" rel="noreferrer"><SocialIcon id={s.id} /> {s.handle}</a>)}
            </div>
            <span className="tag">Venue</span>
            <p className="ct-venue">Siddhartha Academy of Higher Education<br />Kanuru, Vijayawada, Andhra Pradesh</p>
            <a className="btn ghost" href="https://www.google.com/maps/search/?api=1&query=Siddhartha+Academy+of+Higher+Education+Vijayawada" target="_blank" rel="noreferrer">See the area</a>
          </div>
          <div className="ct-people">
            <div className="cm-block">
              <span className="tag">Convener</span>
              <p className="cm-name">{COMMITTEE.convener.name}</p><p className="cm-role">{COMMITTEE.convener.role}</p>
              <span className="tag" style={{ marginTop: 24 }}>Co-Convener</span>
              <p className="cm-name">{COMMITTEE.coConvener.name}</p><p className="cm-role">{COMMITTEE.coConvener.role}</p>
            </div>
            <div className="cm-block">
              <span className="tag">Central Coordinators</span>
              {COMMITTEE.coordinators.map(p => <div key={p.name}><p className="cm-name">{p.name}</p><p className="cm-role">{p.role}</p></div>)}
            </div>
            <div className="cm-block">
              <span className="tag">Student team</span>
              <ul className="ct-team">{contacts.map(c => <li key={c.name}>{c.name}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
