import QRCode from 'qrcode';
import { UPI_LINK } from './payment.ts';
import { FEES } from './festival.ts';
import { isPaymentReference } from './paymentReference.ts';

/** Prefills a request. The organiser must still verify the actual credited bank amount. */
export function registrationUpiLink(passId: string, reference: string): string {
  const fee = FEES.find(pass => pass.id === passId);
  if (!fee || !isPaymentReference(reference)) throw new Error('Invalid payment request.');
  const link = new URL(UPI_LINK);
  link.searchParams.set('am', fee.price.toFixed(2));
  link.searchParams.set('tr', reference);
  link.searchParams.set('tn', reference);
  link.searchParams.delete('mam');
  link.searchParams.delete('refUrl');
  return link.toString();
}

export function paymentQrMatrix(link: string): boolean[][] {
  const { modules } = QRCode.create(link, { errorCorrectionLevel: 'M' });
  return Array.from({ length: modules.size }, (_, row) =>
    Array.from({ length: modules.size }, (_, column) => Boolean(modules.get(row, column))));
}
