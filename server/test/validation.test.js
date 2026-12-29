import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDate, parseReading, parseSignup } from '../src/validation.js';

const reading = { date: '2026-10-15', slot: 'morning', value: '110' };

test('accepts a valid reading', () => {
  assert.deepEqual(parseReading(reading), { ...reading, value: 110 });
});

test('rejects dates that do not exist', () => {
  assert.throws(() => parseDate('2026-02-30'), /valid date/);
});

test('rejects values outside 40 to 600 and decimals', () => {
  for (const value of [39, 601]) {
    assert.throws(() => parseReading({ ...reading, value }), /between 40 and 600/);
  }
  assert.throws(() => parseReading({ ...reading, value: 100.5 }), /whole number/);
});

test('requires a password of at least 8 characters', () => {
  const signup = { name: 'Asha', email: 'asha@example.com', password: 'short' };
  assert.throws(() => parseSignup(signup), /at least 8/);
});
