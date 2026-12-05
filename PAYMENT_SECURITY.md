# Payment security

The current website uses direct UPI and bank transfers. It has no payment gateway credentials, payment API or server-side verification. The UPI address, QR code and receiving bank details are intentionally public. A local pass summary or screenshot does not prove payment and must not grant entry without organiser verification.

Each new registration summary now receives 128 random bits from Web Crypto `getRandomValues`, encoded as a 35-character reference independent of the attendee's name. Random references reduce guessing and accidental collisions; they are not signatures, admission credentials or proof of a bank credit. The site fails rather than generating a predictable fallback when secure randomness is unavailable.

Registration payment becomes available only after a summary exists. Its UPI QR and app link encode the same selected Rs. 300/500 fee and reference. These fields request an amount; they cannot stop a payer changing a request or making a separate smaller transfer. Staff must confirm the recipient, exact credited amount and reference in actual bank settlement records, and mark a payment as used once in their organiser reconciliation record. Sponsorship keeps the bank-issued QR and a manually agreed amount.

The decorative dummy entry QR has been removed. Downloaded PNGs and on-screen summaries explicitly say they are unverified and not valid for entry. No signing key is generated or stored in the browser. Keeping a private key in a static frontend would allow anyone to issue forged passes. Cryptographically verifiable entry passes would require a trusted issuer holding the private key and issuing passes only after checking payment; gate scanners would use its public verification key and a way to prevent replay.

Production HTML includes a restrictive CSP meta tag so its supported directives also apply on GitHub Pages. Development omits this production policy to allow Vite's development tooling. GitHub Pages ignores Cloudflare `_headers` and Apache `.htaccess`; response-only controls such as CSP `frame-ancestors`, X-Frame-Options, HSTS configuration and nosniff still require hosting support. Inline stylesheet blocks, inline event handlers and eval are blocked. Only style attributes are permitted for dynamic React/GSAP styling. The source policy and Cloudflare/Apache settings are checked together to prevent configuration drift.

The unused legacy `RegisterPage.tsx` and its exclusive background component have been removed. The only routed registration flow creates an unverified payment summary. CI and the build reject the old false-verification success copy if it is reintroduced.

Remaining boundaries are deliberate, not automatic checks: the institution's receiving account, UPI ID and sponsorship contact/tax information are public so visitors can pay or arrange sponsorship; browser-side encryption cannot make public recipient details secret. Organisers must verify actual bank credits and prevent reuse in their reconciliation records. Full response-header control requires a compatible host or an authorised proxy; an HTML meta tag cannot supply it. This static application does not claim automated payment verification, signed admission passes, or complete protection against every attack.

A live GitHub Pages response check on 5 December 2026 returned GitHub's own Strict-Transport-Security header. Custom X-Frame-Options, X-Content-Type-Options, Permissions-Policy and a CSP response header were not returned. The supported CSP directives are instead delivered by the production HTML meta tag; frame-ancestor restrictions still require a different host or proxy.

Keep gateway secret keys, webhook secrets and bank credentials out of `src`, `public`, frontend environment variables and browser storage. `VITE_*` values are public in the generated browser bundle. Store future secrets in the payment backend's secret manager. Never ask users for a UPI PIN, OTP or bank password on this site.

`npm run build` checks source, public assets, environment names and built assets for common credential patterns and private files. It stops on a match without printing the credential. This is a guard against common mistakes, not proof that arbitrary secrets cannot be exposed. Deploy only `dist`; do not publish the repository or use the Vite development server as a public production server.

Before enabling automatic paid passes, implement server-side order creation with authoritative prices; verify signed payment callbacks and payment status, amount, currency and order through the gateway; record each successful transaction once; and issue a server-verifiable pass only after confirmation. This requires a real backend and merchant account, which are not configured here. Never trust a browser success flag or client-generated pass as proof of payment.

If a private key has ever reached a public build, repository or log, revoke and rotate it with the provider. Removing it from the latest build does not invalidate copies.

The supplied GLB embeds its textures. Three.js reads these through temporary blob URLs, so connect-src permits self and blob only; no external API or credential endpoint is allowed by this change.

The rigged GLB uses the bundled Meshopt WebAssembly decoder. CSP permits `wasm-unsafe-eval` for WebAssembly compilation; JavaScript `unsafe-eval`, inline scripts and inline handlers remain blocked. The decoder is bundled locally and needs no external CDN or worker permissions.
