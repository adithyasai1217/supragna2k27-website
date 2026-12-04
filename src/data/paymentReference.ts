const PREFIX = /^(CEN|ENG|SCI|MGT|ARC|LAW)$/;
export const isPaymentReference = (value: string) => /^SUP27-(CEN|ENG|SCI|MGT|ARC|LAW)-[0-9A-Z]{25}$/.test(value);

/** 128 random bits, encoded in 25 base-36 characters; not a payment proof or an entry credential. */
export function createPaymentReference(prefix: string): string {
  if (!PREFIX.test(prefix)) throw new Error('Invalid registration category.');
  if (typeof globalThis.crypto?.getRandomValues !== 'function') {
    throw new Error('Secure reference generation is unavailable. Please use an up-to-date browser.');
  }
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  const token = BigInt(`0x${hex}`).toString(36).padStart(25, '0').toUpperCase();
  return `SUP27-${prefix}-${token}`;
}
