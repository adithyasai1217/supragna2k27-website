export type PaidRegistrationInput = {
  name: string; email: string; college: string; roll: string; mobile: string;
  passId: '1-day' | '2-days'; day: 'day-1' | 'day-2' | 'both';
  reference: string; utr: string;
};

/** Validates operator input. The same payment and access constraints are enforced by Firestore Rules. */
export function validatePaidRegistration(input: PaidRegistrationInput) {
  const data = {
    name: input.name.trim(), email: input.email.trim().toLowerCase(), college: input.college.trim(),
    roll: input.roll.trim(), mobile: input.mobile.trim(), passId: input.passId, day: input.day,
    reference: input.reference.trim().toUpperCase(), utr: input.utr.trim(),
  };
  if (data.name.length < 2 || data.name.length > 120) throw new Error('Enter a name between 2 and 120 characters.');
  if (data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new Error('Enter a valid email address.');
  if (!data.college || data.college.length > 200) throw new Error('Enter the college, up to 200 characters.');
  if (!data.roll || data.roll.length > 80) throw new Error('Enter the roll number, up to 80 characters.');
  if (!/^[6-9]\d{9}$/.test(data.mobile)) throw new Error('Enter a 10-digit Indian mobile number.');
  if (!/^\d{12}$/.test(data.utr)) throw new Error('Enter the 12-digit UPI transaction reference from the bank record.');
  if (!/^SUP27-CEN-[A-Z0-9-]{4,40}$/.test(data.reference)) throw new Error('Enter the SUP27-CEN pass reference from the student summary.');
  if (!(data.passId === '2-days' && data.day === 'both') && !(data.passId === '1-day' && ['day-1', 'day-2'].includes(data.day))) {
    throw new Error('Choose a valid pass and day.');
  }
  return { ...data, amountRupees: data.passId === '1-day' ? 300 : 500, currency: 'INR' as const, method: 'upi' as const, status: 'paid' as const };
}
