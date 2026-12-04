// Run only by the Firebase project owner in a trusted shell with gcloud signed in.
// Uses a short-lived Google OAuth token in memory; never writes a private key or prints a token.
import { execFileSync } from 'node:child_process';

const [uid, expectedEmail] = process.argv.slice(2);
if (!uid || !/^[A-Za-z0-9:_-]{1,128}$/.test(uid) || !expectedEmail?.includes('@')) {
  throw new Error('Usage: node scripts/grant-registration-admin.mjs FIREBASE_UID EXPECTED_GOOGLE_EMAIL');
}
const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim();
const endpoint = 'https://identitytoolkit.googleapis.com/v1/projects/supragna-70b3e/accounts:';
async function request(method, data) {
  const response = await fetch(endpoint + method, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error(`Firebase owner operation failed (${response.status}). Check your project permissions.`);
  return response.json();
}
const lookup = await request('lookup', { localId: [uid] });
const user = lookup.users?.[0];
if (!user || user.localId !== uid || user.email?.toLowerCase() !== expectedEmail.toLowerCase()
  || user.emailVerified !== true || !user.providerUserInfo?.some(provider => provider.providerId === 'google.com')) {
  throw new Error('The UID must match the expected, verified Google account. No permissions were changed.');
}
const existing = JSON.parse(user.customAttributes || '{}');
await request('update', { localId: uid, customAttributes: JSON.stringify({ ...existing, registrationAdmin: true }) });
console.log('Organiser permission granted to the verified account. Sign out of the organiser page and sign in again.');
