export function routeLocation(href: string, base = '/') {
  const url = new URL(href, 'https://route.invalid/');
  if (url.origin !== 'https://route.invalid') throw new Error('Expected an internal route');
  const prefix = base.replace(/\/$/, '');
  let pathname = url.pathname;
  if (prefix && (pathname === prefix || pathname.startsWith(prefix + '/'))) pathname = pathname.slice(prefix.length);
  pathname = pathname.replace(/\/+$/, '') || '/';
  return { pathname, search: url.search, hash: url.hash, href: pathname + url.search + url.hash };
}
