/** Real links must retain the deployment subdirectory, including modified/new-tab clicks. */
export function routeHref(href: string, base: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const prefix = `/${base.replace(/^\/+|\/+$/g, '')}`;
  if (prefix === '/' || href === prefix || href.startsWith(`${prefix}/`)) return href;
  return `${prefix}${href}`;
}
