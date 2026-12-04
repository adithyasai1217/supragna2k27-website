import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validatePaidRegistration} from '../src/firebase/paidRegistration.ts';
const valid={name:'Student Name',email:' Student@Example.com ',college:'College',roll:'ROLL001',mobile:'9876543210',passId:'2-days',day:'both',reference:'SUP27-CEN-1234',utr:'123456789012'};
test('normalises contact details and derives the fee from the pass',()=>{
  const data=validatePaidRegistration(valid);
  assert.equal(data.email,'student@example.com'); assert.equal(data.amountRupees,500); assert.equal(data.status,'paid');
  assert.equal(validatePaidRegistration({...valid,passId:'1-day',day:'day-1'}).amountRupees,300);
});
test('rejects incomplete student details and invalid transaction references',()=>{
  for(const change of [{name:' '},{email:'not an email'},{college:''},{roll:''},{mobile:'123'},{utr:'fake-payment'},{reference:'fake'},{passId:'1-day',day:'both'},{passId:'free'}]) {
    assert.throws(()=>validatePaidRegistration({...valid,...change}));
  }
});
