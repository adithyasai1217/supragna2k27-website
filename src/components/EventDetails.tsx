import type { CompetitionEvent } from '../data/engineeringDepartments';
import './school.css';

export function CoordinatorContacts({ contacts }: { contacts: CompetitionEvent['coordinators'] }) {
  return <ul className="sc-contacts">{contacts.map(contact => {
    const digits = contact.contact.replace(/\D/g, '');
    const tel = digits.length === 10 ? `+91${digits}` : digits.length === 12 && digits.startsWith('91') ? `+${digits}` : '';
    return <li key={`${contact.name}-${contact.role}`}>
      {contact.role && <span className="fineprint">{contact.role}</span>}
      <strong>{contact.name}</strong>
      {tel && <a href={`tel:${tel}`} aria-label={`Call ${contact.name}`}>+91 {digits.slice(-10, -5)} {digits.slice(-5)}</a>}
    </li>;
  })}</ul>;
}

export default function EventDetails({ event: e, onRegister }: { event: CompetitionEvent; onRegister: () => void }) {
  return <>
    {e.tagline && <p className="sc-tag">{e.tagline}</p>}
    <p>{e.about}</p>
    <dl className="sc-facts">
      <div><dt>When</dt><dd>{e.schedule}</dd></div>
      <div><dt>Where</dt><dd>{e.venue}</dd></div>
      <div><dt>Team</dt><dd>{e.teamSize}</dd></div>
      {(e.eligibility || e.sourceDocument) && <div><dt>Eligibility</dt><dd>{e.eligibility || 'Open to all students'}</dd></div>}
      {e.format && <div><dt>Event type</dt><dd>{e.format}</dd></div>}
      {e.awards && <div><dt>Awards</dt><dd>{e.awards}</dd></div>}
    </dl>
    {e.rules.length > 0 ? <div className="sc-rule-block"><h4 className="eyebrow">Rules &amp; judging</h4><ul className="sc-rules">{e.rules.map(rule => <li key={rule}>{rule}</li>)}</ul></div>
      : <p className="fineprint">Detailed rules will be announced.</p>}
    {e.sourceDocument && e.coordinators.length > 0 && <div className="sc-rule-block"><h4 className="eyebrow">Event coordinators</h4><CoordinatorContacts contacts={e.coordinators} /></div>}
    <button className="btn" onClick={onRegister}>Register for {e.name}</button>
  </>;
}
