# Paid registrations in Firebase

Students use the existing institution UPI QR. Their form creates a local, unverified summary; it does not save student details to Firebase. After checking the actual credited transaction in the institution's bank account, an authorised organiser signs in at `/registration-admin` and records the paid registration. A screenshot, a typed transaction ID or a browser `paid` flag alone is not proof of payment.

The implementation stores only confirmed registrations in `paidRegistrations/{12-digit UPI reference}`. Stored fields are name, email, college, roll, mobile, pass/day, pass reference, bank reference, INR amount, payment method/status, verifier UID and server verification time. There is no pending-registration collection, payment screenshot upload or analytics tracking. Manual verification depends on the organiser checking the bank record correctly.

`firestore.rules` permits only authenticated accounts with the owner-assigned `registrationAdmin: true` custom claim to read/create these records. It checks the full schema, fee/day combination, bank-reference document ID, verifier identity and server timestamp. Updates and deletes are denied, preventing reusing an existing transaction reference. The client uses a transaction to detect duplicates without overwriting records. A project owner can make corrections through the trusted Firebase console if necessary.

## Activation (requires the Firebase project owner)

1. In Firebase Console, open `supragna-70b3e`. Create the default Cloud Firestore database in production mode if absent. Confirm the desired data location before creation.
2. Review existing rules before replacing them. After `firebase login`, deploy the reviewed rules with `npx firebase-tools@15.38.1 deploy --only firestore:rules --project supragna-70b3e`. Local rule files do not change live permissions by themselves.
3. Enable Google under Authentication > Sign-in method. Add `adithyasai1217.github.io` to Authentication > Settings > Authorised domains. Add `localhost` only for local admin testing.
4. The intended organiser signs in once at `/registration-admin`. Their account is denied registration access until authorised. Copy their UID from Authentication > Users.
5. In a trusted Google Cloud Shell or owner workstation with `gcloud` signed into this project, run `node scripts/grant-registration-admin.mjs FIREBASE_UID EXPECTED_GOOGLE_EMAIL`. It verifies the UID belongs to that verified Google account, preserves other claims and grants only `registrationAdmin`. This requires Firebase Authentication administrator permissions; the public web config cannot grant roles.
6. Sign out and back in. Check a genuine bank payment before saving a real registration. Do not create fake records in the live database for testing.

The web configuration is a public Firebase identifier, not an administrator credential. Restrict its Google APIs and website origins appropriately in Google Cloud Console. Keep service-account keys, bank credentials, OTPs and UPI PINs out of the frontend, GitHub and chat. Organiser sign-in uses memory persistence; student fields are not stored in browser storage.

GitHub Pages does not apply Cloudflare `_headers` or Apache `.htaccess`; those files apply to their respective hosts. They are not evidence of headers on the GitHub Pages site.

## Validation

`npm run test:registration` validates operator input and fees. `npm run test:firestore` requires Java 21 and runs only against the isolated `demo-supragna-paid` emulator project. It checks anonymous/student denial, organiser creates/reads, duplicate/update/delete denial, invalid fees/status/fields, forged timestamps/verifiers and default denial of other collections.

`npm run build` checks source, public assets, environment names and built assets for common credential patterns and private files. This reduces accidental exposure, but is not proof that arbitrary secrets cannot leak. Automatic payment confirmation would require a payment gateway and server verification; the current QR does not notify Firebase of bank credits.

If a private key has ever reached a public build, repository or log, revoke and rotate it with the provider. Removing it from the latest build does not invalidate copies.
