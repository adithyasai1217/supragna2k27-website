# Payment security

The current website uses direct UPI and bank transfers. It has no payment gateway credentials, payment API or server-side verification. The UPI address, QR code and receiving bank details are intentionally public. A local pass summary or screenshot does not prove payment and must not grant entry without organiser verification.

Keep gateway secret keys, webhook secrets and bank credentials out of `src`, `public`, frontend environment variables and browser storage. `VITE_*` values are public in the generated browser bundle. Store future secrets in the payment backend's secret manager. Never ask users for a UPI PIN, OTP or bank password on this site.

`npm run build` checks source, public assets, environment names and built assets for common credential patterns and private files. It stops on a match without printing the credential. This is a guard against common mistakes, not proof that arbitrary secrets cannot be exposed. Deploy only `dist`; do not publish the repository or use the Vite development server as a public production server.

Before enabling automatic paid passes, implement server-side order creation with authoritative prices; verify signed payment callbacks and payment status, amount, currency and order through the gateway; record each successful transaction once; and issue a server-verifiable pass only after confirmation. This requires a real backend and merchant account, which are not configured here. Never trust a browser success flag or client-generated pass as proof of payment.

If a private key has ever reached a public build, repository or log, revoke and rotate it with the provider. Removing it from the latest build does not invalidate copies.
