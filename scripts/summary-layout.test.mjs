import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wrap } from '../src/pages/registration/ticket.ts';

test('long unbroken names and college names wrap without clipping or dropping characters', () => {
  const context = { measureText: text => ({ width: text.length * 10 }) };
  for (const text of ['A'.repeat(160), 'InstituteOfTechnology'.repeat(7), 'An ordinary full name']) {
    const lines = wrap(context, text, 100);
    assert(lines.every(line => context.measureText(line).width <= 100));
    assert.equal(lines.join('').replaceAll(' ', ''), text.replaceAll(' ', ''));
  }
});
