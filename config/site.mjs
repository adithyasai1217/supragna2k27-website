// The official domain stays the default until the owner explicitly configures another URL.
export const OFFICIAL_SITE_URL = 'https://supragna2k27.in';
export function siteUrl(value = OFFICIAL_SITE_URL) {
  const url = new URL(value || OFFICIAL_SITE_URL);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('VITE_SITE_URL must be an HTTP(S) public URL without credentials, query or hash');
  return url.href.replace(/\/+$/, '');
}
export function publicUrl(path = '/', website = OFFICIAL_SITE_URL) {
  return siteUrl(website) + '/' + path.replace(/^\/+|\/+$/g, '');
}
