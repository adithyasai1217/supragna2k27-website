import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { adminAuth, registrationDb } from './client';
import { validatePaidRegistration, type PaidRegistrationInput } from './paidRegistration';

export async function savePaidRegistration(input: PaidRegistrationInput, bankConfirmed: boolean) {
  if (!bankConfirmed) throw new Error('Check the credited transaction in the institution’s bank account first.');
  const user = adminAuth.currentUser;
  if (!user || (await user.getIdTokenResult(true)).claims.registrationAdmin !== true) {
    throw new Error('An authorised registration organiser must sign in.');
  }
  const data = validatePaidRegistration(input);
  const record = doc(registrationDb, 'paidRegistrations', data.utr);
  await runTransaction(registrationDb, async transaction => {
    if ((await transaction.get(record)).exists()) throw new Error('This UPI transaction reference is already registered. It cannot be used twice.');
    transaction.set(record, { ...data, verifiedBy: user.uid, verifiedAt: serverTimestamp() });
  });
  return data.reference;
}
