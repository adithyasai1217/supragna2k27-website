// Single source for the official poster facts (WhatsApp poster, 2026-11-27).
import type { CompetitionEvent } from './engineeringDepartments';
import type { SchoolId } from './schoolsData';
import { OFFICIAL_CENTRAL_EVENTS } from './officialEvents.ts';

export const FEST = {
  name: 'SUPRAGNA 2K27',
  tagline: 'A Central Level Event',
  dates: '19th & 20th February 2027',
  datesShort: '19 & 20 Feb 2027',
  // ponytail: fixed 9:00 IST start; change here if the schedule moves.
  startsAt: new Date('2027-02-19T09:00:00+05:30'),
  institution: 'Siddhartha Academy of Higher Education',
  institutionNote: 'Deemed to be University, Vijayawada',
};

export const FEES = [
  { id: '1-day' as const, label: 'One Day', price: 300 },
  { id: '2-days' as const, label: 'Two Days', price: 500 },
];

export const SOCIALS = [
  { id: 'instagram', label: 'Instagram', handle: '@supragna_2k27', href: 'https://www.instagram.com/supragna_2k27/' },
  { id: 'facebook', label: 'Facebook', handle: 'Supragna 2K27', href: 'https://www.facebook.com/profile.php?id=61595533827037' },
  { id: 'x', label: 'X', handle: '@supragna_2k27', href: 'https://x.com/supragna_2k27' },
];

export const SCHOOLS: { id: SchoolId; name: string; kanji: string; route: string }[] = [
  { id: 'engineering', name: 'Engineering', kanji: '工', route: '/school-of-engineering' },
  { id: 'science', name: 'Science', kanji: '理', route: '/school-of-science' },
  { id: 'management', name: 'Management', kanji: '経', route: '/school-of-management' },
  { id: 'arts-commerce', name: 'Arts & Commerce', kanji: '芸', route: '/school-of-arts-and-commerce' },
  { id: 'law', name: 'Law', kanji: '法', route: '/school-of-law' },
];

export const COMMITTEE = {
  chiefPatron: { name: 'Sri K. V. Chowdary, IRS', role: 'Chancellor' },
  patrons: [
    { name: 'Sri M. Rajayya', role: 'President, SAGTE' },
    { name: 'Sri P. Lakshmana Rao', role: 'Secretary, SAGTE' },
    { name: 'Prof. P. Venkateswara Rao', role: 'Vice Chancellor' },
    { name: 'Dr. A. V. Ratna Prasad', role: 'Pro-Vice Chancellor' },
  ],
  convener: { name: 'Dr. M. Suneetha', role: 'Dean R&D, Technology Development · Professor & Head, AI' },
  coConvener: { name: 'Dr. Y. Sandeep', role: 'Sr. Assistant Professor, AI' },
  coordinators: [
    { name: 'Dr. S. Suhasini', role: 'Associate Professor, AI' },
    { name: 'Dr. G. Kalyani', role: 'Associate Professor, AI' },
    { name: 'Dr. S. Jayaprakash', role: 'Sr. Assistant Professor, AI' },
  ],
};

// Poster event list, enriched below with the supplied organiser rules where available.
const TBA = 'To be announced';
const central = (
  id: string,
  name: string,
  kanji: string,
  category: CompetitionEvent['category'],
  tagline: string,
  about: string,
): CompetitionEvent & { kanji: string } => ({
  id, name, kanji, category, tagline, about,
  prizePool: TBA, schedule: TBA, venue: TBA, teamSize: TBA,
  rules: ['Full rules will be published before registration closes.'],
  coordinators: [],
});

export const CENTRAL_EVENTS = [
  central('robo-war', 'Robo War', '戦', 'Robotics / Combat', 'Build it, then break it', 'Combat robots fight inside the arena until one is left moving.'),
  central('e-revive', 'E-Revive', '再', 'Design & Build', 'Old electronics, new life', 'Teams turn e-waste into working, useful devices.'),
  central('gatequest', 'GateQuest', '門', 'Technical', 'Think Fast - Solve Smart - Unlock the Future', 'Solve logic and circuit puzzles as a team to unlock an escape room.'),
  central('pitchcraft', 'PitchCraft', '商', 'Management', 'Pitch the panel', 'Founders pitch a startup idea to a panel and defend the numbers.'),
  central('ai-video-innovation', 'AI Video Innovation', '映', 'Technical', 'Film made with AI', 'Short films and explainers made with generative video tools.'),
  central('e-poster', 'E-Poster', '絵', 'Technical', 'Research on one screen', 'Present a project or paper as a digital poster to judges.'),
  central('ai-odyssey', 'AI Odyssey', '智', 'Hackathon', 'The AI build sprint', 'Build and demo a working AI application against the clock.'),
].map(event => ({ ...event, ...OFFICIAL_CENTRAL_EVENTS[event.id] }));
