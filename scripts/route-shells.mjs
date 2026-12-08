import { readFile, writeFile, mkdir } from 'node:fs/promises';

export const ROUTE_TITLES = {
  '': 'SUPRAGNA 2K27 | 19 & 20 February 2027',
  events: 'Events & Competitions', aboutus: 'About', register: 'Registration Coming Soon', contact: 'Contact',
  sponsors: 'Sponsors', mediaPartners: 'Media Partners', brochure: 'Brochure',
  'school-of-engineering': 'School of Engineering', 'school-of-science': 'School of Science',
  'school-of-management': 'School of Management', 'school-of-arts-and-commerce': 'School of Arts & Commerce',
  'school-of-law': 'School of Law',
};
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export async function writeRouteShells(directory = 'dist') {
  const template = await readFile(`${directory}/index.html`, 'utf8');
  const assetBase = template.match(/<script[^>]*src="([^"]*)assets\//)?.[1] || '/';
  const description = 'SUPRAGNA 2K27, 19 & 20 February 2027, Siddhartha Academy of Higher Education, Vijayawada. Six central events and competitions across five schools.';
  for (const [route, label] of Object.entries(ROUTE_TITLES)) {
    const title = route ? `${label} | SUPRAGNA 2K27` : label;
    const url = `https://supragna2k27.in/${route}`;
    const preload = route ? '' : `<link rel="preload" as="image" href="${assetBase}images/intro/torii.webp" fetchpriority="high">`;
    const head = `${preload}<title data-static-metadata>${escape(title)}</title><meta data-static-metadata name="description" content="${escape(description)}"><link rel="canonical" href="${url}">`;
    const html = template.replace('</head>', `${head}</head>`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${escape(title)}`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${escape(title)}`)
      .replace(/(<meta name="twitter:url" content=")[^"]*/, `$1${url}`);
    const folder = route ? `${directory}/${route}` : directory;
    await mkdir(folder, { recursive: true });
    await writeFile(`${folder}/index.html`, html);
  }
}
if (process.argv[1]?.endsWith('route-shells.mjs')) await writeRouteShells();
