import assert from 'node:assert/strict';
import { test } from 'node:test';
import { secretIssues, privateAsset } from './security-check.mjs';

test('blocks private credentials without including their values in diagnostics', () => {
  const credential = 'sk_' + 'live_' + 'a'.repeat(24);
  assert.deepEqual(secretIssues(credential), ['Stripe secret key']);
  assert(!secretIssues(credential).join().includes(credential));
  assert(secretIssues('key_secret: "' + 'b'.repeat(24) + '"').length);
  assert(secretIssues('-----BEGIN ' + 'PRIVATE KEY-----').length);
});
test('blocks secrets exposed as client environment variables', () => {
  for (const name of ['VITE_PAYMENT_SECRET', 'VITE_API_KEY', 'VITE_ACCESS_TOKEN']) assert(secretIssues(name).length);
  assert.deepEqual(secretIssues('VITE_RAZORPAY_KEY_ID=rzp_test_public'), []);
  assert.deepEqual(secretIssues('upi://pay?pa=institution@bank&cu=INR'), []);
});
test('blocks private assets and source maps from published directories', () => {
  for (const file of ['public/.env', 'public/.env.production', 'dist/.git/config', 'public/.secrets/key', 'public/bank.pem', 'dist/assets/main.js.map']) assert(privateAsset(file), file);
  for (const file of ['public/images/logo.webp', 'dist/assets/payment.js', 'public/_headers']) assert(!privateAsset(file), file);
});
