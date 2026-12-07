import { CENTRAL_EVENTS } from './festival.ts';
import { schoolsConfigMap } from './schoolsData.ts';
import type { CompetitionEvent } from './engineeringDepartments';

export interface DocumentEventGroup {
  id: string;
  name: string;
  kanji: string;
  events: { event: CompetitionEvent; registrationHref: string }[];
}

/** One catalogue from the same document-backed records used by school detail pages. */
export const DOCUMENT_EVENT_GROUPS: DocumentEventGroup[] = [
  {
    id: 'central', name: 'Central events', kanji: '祭',
    events: CENTRAL_EVENTS.filter(event => event.sourceDocument).map(event => ({ event, registrationHref: `/register?school=central&event=${event.id}` })),
  },
  ...Object.values(schoolsConfigMap).flatMap(school => school.departments.flatMap(department => {
    const events = department.events.filter(event => event.sourceDocument);
    return events.length ? [{
      id: `${school.id}-${department.id}`, name: `${school.name} · ${department.name}`, kanji: '学',
      events: events.map(event => ({ event, registrationHref: `/register?school=${school.id}&dept=${department.id}&event=${event.id}` })),
    }] : [];
  })),
];
export const DOCUMENT_EVENT_COUNT = DOCUMENT_EVENT_GROUPS.reduce((count, group) => count + group.events.length, 0);
