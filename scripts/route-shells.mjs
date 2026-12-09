import { publicUrl, siteUrl } from '../config/site.mjs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

export const ROUTE_TITLES = {
  '': 'SUPRAGNA 2K27 | 19 & 20 February 2027',
  schools: 'Schools & Competitions', events: 'Events & Competitions', aboutus: 'About', register: 'Registration Coming Soon', contact: 'Contact',
  sponsors: 'Sponsors', mediaPartners: 'Media Partners', brochure: 'Brochure',
  'school-of-engineering': 'School of Engineering', 'school-of-science': 'School of Science',
  'school-of-management': 'School of Management', 'school-of-arts-and-commerce': 'School of Arts & Commerce',
  'school-of-law': 'School of Law',
};
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export async function writeRouteShells(directory = 'dist', website = siteUrl(process.env.VITE_SITE_URL)) {
  const template = await readFile(`${directory}/index.html`, 'utf8');
  const assetBase = template.match(/<script[^>]*src="([^"]*)assets\//)?.[1] || '/';
  const description = 'SUPRAGNA 2K27, 19 & 20 February 2027, Siddhartha Academy of Higher Education, Vijayawada. Six central events and competitions across five schools.';
  for (const [route, label] of Object.entries(ROUTE_TITLES)) {
    const title = route ? `${label} | SUPRAGNA 2K27` : label;
    const url = publicUrl(route, website);
    const preload = route ? '' : `<link rel="preload" as="image" href="${assetBase}images/intro/torii.webp" fetchpriority="high">`;
    const head = `${preload}<title data-static-metadata>${escape(title)}</title><meta data-static-metadata name="description" content="${escape(description)}"><link rel="canonical" href="${url}">`;
    const routeTemplate = route ? template.replace(/<link\b[^>]*data-home-logo[^>]*>/g, '') : template;
    const html = routeTemplate.replace('</head>', `${head}</head>`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${escape(title)}`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${escape(title)}`)
      .replace(/(<meta name="twitter:url" content=")[^"]*/, `$1${url}`);
    const folder = route ? `${directory}/${route}` : directory;
    await mkdir(folder, { recursive: true });
    await writeFile(`${folder}/index.html`, html);
  }
  const notFound = template.replace(/<link\b[^>]*data-home-logo[^>]*>/g, '').replace('</head>', '<title data-static-metadata>Not found | SUPRAGNA 2K27</title><meta data-static-metadata name="robots" content="noindex"></head>');
  await writeFile(`${directory}/404.html`, notFound);
  const urls = Object.keys(ROUTE_TITLES).map(route => `<url><loc>${escape(publicUrl(route, website))}</loc></url>`).join('');
  await writeFile(`${directory}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  await writeFile(`${directory}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${publicUrl('sitemap.xml', website)}\n`);
}
if (process.argv[1]?.endsWith('route-shells.mjs')) await writeRouteShells();
