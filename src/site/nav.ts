import { useContext, type MouseEvent } from 'react';
import { navContext } from '../navigationContext';
import { routeHref } from './routeHref';

export const siteHref = (href: string) => routeHref(href, import.meta.env.BASE_URL);

export const NAV_LINKS = [
  { href: '/', label: 'Home', kanji: '家' },
  { href: '/events', label: 'Events', kanji: '祭' },
  { href: '/aboutus', label: 'About', kanji: '志' },
  // { href: '/gallery', label: 'Gallery', kanji: '写' }, // parked until photos/videos arrive
  { href: '/sponsors', label: 'Sponsors', kanji: '援' },
  { href: '/mediaPartners', label: 'Media Partners', kanji: '報' },
  { href: '/brochure', label: 'Brochure', kanji: '冊' },
  { href: '/contact', label: 'Contact', kanji: '便' },
];

/** Internal links navigate directly; only primary navigation opts into the page transition. */
export function useGo(transition = false) {
  const { goToPage } = useContext(navContext);
  return (href: string) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    goToPage?.(href, { transition });
  };
}
