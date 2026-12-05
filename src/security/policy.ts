/** Static-host policy. Dynamic React/GSAP style attributes are permitted; inline style blocks are not. */
export const META_CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://www.youtube.com; script-src-attr 'none'; style-src 'self'; style-src-elem 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'";

// frame-ancestors is effective only as a response header, never through a meta tag.
export const RESPONSE_CSP = `${META_CSP}; frame-ancestors 'none'`;
