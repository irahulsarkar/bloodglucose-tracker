import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reportRange } from '../src/reports.js';

const cases = [
  ['daily', '2026-10-15', '2026-10-15', '2026-10-15'],
  ['month-to-date', '2026-10-15', '2026-10-01', '2026-10-15'],
  ['month-to-date', '2026-10-01', '2026-10-01', '2026-10-01'],
  ['monthly', '2026-10-15', '2026-09-01', '2026-09-30'],
  ['monthly', '2026-01-31', '2025-12-01', '2025-12-31'],
  ['monthly', '2024-03-31', '2024-02-01', '2024-02-29'],
];

for (const [type, date, from, to] of cases) {
  test(`${type} report for ${date} covers ${from} to ${to}`, () => {
    assert.deepEqual(reportRange(type, date), { from, to });
  });
}
