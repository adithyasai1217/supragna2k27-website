import { publicUrl, siteUrl } from '../../config/site.mjs';
export const SITE_URL = siteUrl(import.meta.env.VITE_SITE_URL);
export const canonicalUrl = (path = '/') => publicUrl(path, SITE_URL);
