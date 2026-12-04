import { after, before, beforeEach, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore';
import { validatePaidRegistration } from '../src/firebase/paidRegistration.ts';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run these tests through test:firestore. Never test against a live database.');
let env;
const input = {name:'Test Student',email:'student@example.com',college:'Test College',roll:'TEST001',mobile:'9876543210',passId:'2-days',day:'both',reference:'SUP27-CEN-1234',utr:'123456789012'};
const paid = () => ({...validatePaidRegistration(input),verifiedBy:'organiser',verifiedAt:serverTimestamp()});
const record = db => doc(db,'paidRegistrations',input.utr);
before(async () => { env=await initializeTestEnvironment({projectId:'demo-supragna-paid',firestore:{rules:await readFile('firestore.rules','utf8')}}); });
beforeEach(async () => { await env.clearFirestore(); });
after(async () => { await env?.cleanup(); });

test('anonymous visitors cannot read, list or write paid records',async()=>{
  const db=env.unauthenticatedContext().firestore();
  await assertFails(getDoc(record(db))); await assertFails(getDocs(collection(db,'paidRegistrations')));
  await assertFails(setDoc(record(db),paid()));
});
test('a signed-in student cannot self-approve or read registrations',async()=>{
  const db=env.authenticatedContext('student',{registrationAdmin:false}).firestore();
  await assertFails(setDoc(record(db),{...paid(),verifiedBy:'student'}));
  await assertFails(getDoc(record(db)));
});
test('an authorised organiser can save and read a fully paid record',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  await assertSucceeds(setDoc(record(db),paid()));
  await assertSucceeds(getDoc(record(db)));
});
test('the UPI reference cannot be overwritten or reused, even by an organiser',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  await assertSucceeds(setDoc(record(db),paid()));
  await assertFails(setDoc(record(db),{...paid(),name:'Another Student'}));
  await assertFails(updateDoc(record(db),{amountRupees:300}));
  await assertFails(deleteDoc(record(db)));
});
test('invalid amounts, unpaid status, mismatched days and unrecognised fields are denied',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  for(const patch of [{amountRupees:1},{amountRupees:300},{status:'pending'},{day:'day-1'},{currency:'USD'},{extra:'not allowed'}]) {
    await assertFails(setDoc(record(db),{...paid(),...patch}));
  }
});
test('an organiser cannot forge the verifier, timestamp or payment reference',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  await assertFails(setDoc(record(db),{...paid(),verifiedBy:'someone-else'}));
  await assertFails(setDoc(record(db),{...paid(),verifiedAt:Timestamp.fromMillis(0)}));
  await assertFails(setDoc(doc(db,'paidRegistrations','999999999999'),paid()));
});
test('a valid one-day paid registration requires its matching fee and day',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  await assertSucceeds(setDoc(record(db),{...paid(),passId:'1-day',day:'day-2',amountRupees:300}));
});
test('other collections are denied by default',async()=>{
  const db=env.authenticatedContext('organiser',{registrationAdmin:true}).firestore();
  await assertFails(setDoc(doc(db,'pendingRegistrations','example'),{email:'student@example.com'}));
});
