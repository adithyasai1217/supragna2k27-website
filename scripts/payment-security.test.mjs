import assert from 'node:assert/strict';
import { afterEach, mock, test } from 'node:test';
import jsQR from 'jsqr';
import { createPaymentReference, isPaymentReference } from '../src/data/paymentReference.ts';
import { paymentQrMatrix, registrationUpiLink } from '../src/data/upiRequest.ts';

afterEach(()=>mock.restoreAll());

test('uses all 128 CSPRNG bits and preserves them in the reference',()=>{
  mock.method(globalThis.crypto,'getRandomValues',bytes=>{
    assert.equal(bytes.byteLength,16); bytes.fill(255); return bytes;
  });
  const reference=createPaymentReference('CEN');
  assert(isPaymentReference(reference));
  assert.equal(reference.length,35);
  const decoded=[...reference.slice(10)].reduce((value,digit)=>value*36n+BigInt(parseInt(digit,36)),0n);
  assert.equal(decoded,(1n<<128n)-1n);
});
test('never falls back to predictable references if secure randomness fails',()=>{
  mock.method(globalThis.crypto,'getRandomValues',()=>{throw new Error('CSPRNG unavailable');});
  assert.throws(()=>createPaymentReference('CEN'),/CSPRNG unavailable/);
  assert.throws(()=>createPaymentReference('UNKNOWN'),/Invalid registration/);
});
test('each summary receives an independent random reference',()=>{
  const refs=Array.from({length:1000},()=>createPaymentReference('CEN'));
  assert.equal(new Set(refs).size,refs.length);
  assert(refs.every(isPaymentReference));
});
test('registration QR and app links carry the selected fee and unique reference',()=>{
  for(const [pass,amount]of [['1-day','300.00'],['2-days','500.00']]){
    const reference=createPaymentReference('CEN');
    const link=registrationUpiLink(pass,reference),url=new URL(link);
    assert.equal(url.protocol,'upi:');
    assert.equal(url.searchParams.get('pa'),'219144671004978@cnrb');
    assert.equal(url.searchParams.get('cu'),'INR');
    assert.equal(url.searchParams.get('am'),amount);
    assert.equal(url.searchParams.get('tr'),reference);
    assert.equal(url.searchParams.get('tn'),reference);
    assert(!url.searchParams.has('mam'));
    const matrix=paymentQrMatrix(link),size=(matrix.length+8)*4;
    const pixels=new Uint8ClampedArray(size*size*4);
    pixels.fill(255);
    matrix.forEach((row,y)=>row.forEach((dark,x)=>{if(dark){
      for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){
        const offset=(((y+4)*4+dy)*size+(x+4)*4+dx)*4;
        pixels[offset]=pixels[offset+1]=pixels[offset+2]=0;
      }
    }}));
    assert.equal(jsQR(pixels,size,size)?.data,link,'An independent QR decoder must recover the exact payment request.');
  }
});
test('invalid fees or reference formats do not produce a payment request',()=>{
  const reference=createPaymentReference('CEN');
  assert.throws(()=>registrationUpiLink('free',reference));
  assert.throws(()=>registrationUpiLink('1-day','SUP27-CEN-1234'));
});
