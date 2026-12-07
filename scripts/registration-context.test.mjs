import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registrationContext } from '../src/data/registrationContext.ts';
import { schoolsConfigMap } from '../src/data/schoolsData.ts';
import { isValidMobileNumber } from '../src/data/registrationConfig.ts';

test('phone validation permits Indian dialing formats but rejects embedded letters and extra plus signs', () => {
  for (const phone of ['9876543210', '+91 98765 43210', '09876543210', '(987) 654-3210']) assert(isValidMobileNumber(phone), phone);
  for (const phone of ['abc9876543210', '98+76543210', '1234567890', '987654321', '++919876543210']) assert(!isValidMobileNumber(phone), phone);
});

test('registration retains a real central or department event without accepting cross-school IDs', () => {
  assert.deepEqual(registrationContext(new URLSearchParams('school=central&event=robo-war')), { name: 'Robo War', invalid: false });
  for (const config of Object.values(schoolsConfigMap)) for (const department of config.departments) for (const event of department.events) {
    const query = new URLSearchParams({ school: config.id, dept: department.id, event: event.id });
    assert.equal(registrationContext(query).name, `${event.name} · ${department.name}`);
    query.set('dept', 'nonexistent');
    assert.deepEqual(registrationContext(query), { invalid: true });
  }
  assert.deepEqual(registrationContext(new URLSearchParams('school=central&event=<script>')), { invalid: true });
  assert.deepEqual(registrationContext(new URLSearchParams('school=unknown&event=robo-war')), { invalid: true });
  assert.deepEqual(registrationContext(new URLSearchParams()), { invalid: false });
});
