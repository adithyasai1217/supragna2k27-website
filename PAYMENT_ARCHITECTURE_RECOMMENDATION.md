# Secure payment architecture recommendation (not implemented)

The current site intentionally remains static. Payment summaries are unverified and cannot establish admission, settlement, authenticity or uniqueness across devices. UPI amount/reference fields are requests, not enforcement. Refreshing the page can create a new reference; no client-only solution provides authoritative idempotency.

## Current organiser procedure

1. Match the institution's bank settlement record against the actual credited amount (Rs. 300 or Rs. 500), payment reference and attendee details.
2. Record approval in an organiser-controlled register. A screenshot, UTR typed by an attendee, QR request or downloaded summary is not proof of settlement.
3. Prevent reuse at the gate using that organiser register. Do not approve entry solely from the website summary.

## Future design requiring explicit approval

- A small server creates an immutable registration/order ID and validates the fee and eligible selection against server-owned data. Idempotency keys prevent repeated order creation.
- A payment provider's authenticated webhook, or authorised organiser reconciliation for direct UPI, changes payment state only after confirming recipient, exact amount, currency and settlement. Verify webhook signatures and replay timestamps; deduplicate event IDs.
- Keep all signing/webhook/database credentials server-side. Store only necessary attendee data, restrict organiser access, define retention/deletion and maintain an audit trail.
- Issue an entry credential only after approval. Sign its opaque ID and expiry with a server-only asymmetric private key. Gate scanners verify with the public key and consult a server for revocation and one-time admission. Offline signature checks alone cannot stop reuse at multiple gates.
- Rate-limit endpoints, use HTTPS, protect organiser actions against CSRF, monitor reconciliation failures and provide a documented recovery process.

No backend, account, Firebase, database, external payment provider or verified pass issuance has been added by this audit.
