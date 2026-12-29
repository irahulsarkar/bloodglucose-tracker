import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

if (!process.env.TEST_DATABASE_URL || process.env.TEST_DATABASE_URL === process.env.DATABASE_URL) {
  throw new Error('Set TEST_DATABASE_URL to a separate database. See .env.example.');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret';

const { default: app } = await import('../src/app.js');
const { createTables, pool } = await import('../src/db.js');
const { today } = await import('../src/validation.js');

const DATE = '2026-10-15';
const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
let server;
let token;

async function call(method, path, body, auth = token) {
  const response = await fetch(`http://localhost:${server.address().port}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth}` },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

async function register(email) {
  const { body } = await call('POST', '/auth/register', { name: 'Asha', email, password: 'secret123' });
  return body.token;
}

const add = (reading) => call('POST', '/readings', { date: DATE, slot: 'morning', value: 100, ...reading });

before(async () => {
  await createTables();
  server = app.listen(0);
});

beforeEach(async () => {
  await pool.query('TRUNCATE users RESTART IDENTITY CASCADE');
  token = await register('asha@example.com');
});

after(async () => {
  server.close();
  await pool.end();
});

test('stores a bcrypt hash, never the password', async () => {
  const { rows } = await pool.query('SELECT password_hash FROM users');
  assert.match(rows[0].password_hash, /^\$2b\$/);
});

test('logs in with the right password only', async () => {
  const good = await call('POST', '/auth/login', { email: 'ASHA@example.com', password: 'secret123' });
  assert.equal(good.status, 200);
  assert.ok(good.body.token);

  const bad = await call('POST', '/auth/login', { email: 'asha@example.com', password: 'wrong' });
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error, 'Incorrect email or password.');
});

test('rejects invalid and duplicate sign-ups', async () => {
  const valid = { name: 'Ravi', email: 'ravi@example.com', password: 'secret123' };
  const attempt = async (change) =>
    (await call('POST', '/auth/register', { ...valid, ...change })).body.error;

  assert.equal(await attempt({ name: ' ' }), 'Please enter your name.');
  assert.equal(await attempt({ email: 'ravi' }), 'Please enter a valid email address.');
  assert.equal(await attempt({ password: 'short' }), 'Password must be at least 8 characters.');
  assert.equal(
    await attempt({ email: 'Asha@Example.com' }),
    'An account with this email already exists.',
  );
});

test('requires a valid login token', async () => {
  assert.equal((await call('GET', '/readings', undefined, 'not-a-token')).status, 401);
  assert.equal((await call('GET', '/reports/daily?date=2026-10-15', undefined, 'not-a-token')).status, 401);
});

test('returns the right message for each invalid reading', async () => {
  const tomorrow = new Date(`${today()}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const range = 'Value must be between 40 and 600 mg/dl.';

  const cases = [
    [{ value: '' }, 'Please enter a glucose value.'],
    [{ value: null }, 'Please enter a glucose value.'],
    [{ value: 39 }, range],
    [{ value: 601 }, range],
    [{ value: -5 }, range],
    [{ value: 100.5 }, 'Value must be a whole number.'],
    [{ value: 'abc' }, 'Value must be a whole number.'],
    [{ slot: 'midnight' }, 'Please choose a time slot.'],
    [{ date: '2026-02-30' }, 'Please choose a valid date.'],
    [{ date: tomorrow.toISOString().slice(0, 10) }, 'Date cannot be in the future.'],
  ];
  for (const [change, message] of cases) {
    const { status, body } = await add(change);
    assert.equal(status, 400, JSON.stringify(change));
    assert.equal(body.error, message, JSON.stringify(change));
  }
});

test('accepts the limits 40 and 600, and a reading for today', async () => {
  assert.equal((await add({ value: 40 })).status, 201);
  assert.equal((await add({ value: 600, slot: 'after_lunch' })).status, 201);
  assert.equal((await add({ date: today() })).status, 201);
});

test('allows one reading per slot and four per day', async () => {
  await add({ slot: 'after_lunch' });
  const duplicate = await add({ slot: 'after_lunch' });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error, 'You already have an After lunch reading for this date.');

  for (const slot of SLOTS) await add({ slot });
  const fifth = await add({ slot: 'morning' });
  assert.equal(fifth.status, 409);
  assert.equal(fifth.body.error, 'You can add only 4 readings per day.');
});

test('saves only one of several identical requests sent together', async () => {
  const results = await Promise.all(Array.from({ length: 5 }, () => add({})));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
});

test('edits and deletes a reading', async () => {
  const { body: morning } = await add({});
  await add({ slot: 'after_lunch' });

  const edited = await call('PUT', `/readings/${morning.id}`, { date: DATE, slot: 'morning', value: 120 });
  assert.deepEqual(edited.body, { id: morning.id, date: DATE, slot: 'morning', value: 120 });

  const clash = await call('PUT', `/readings/${morning.id}`, { date: DATE, slot: 'after_lunch', value: 120 });
  assert.equal(clash.status, 409);

  assert.equal((await call('DELETE', `/readings/${morning.id}`)).status, 204);
  assert.equal((await call('DELETE', `/readings/${morning.id}`)).status, 404);
  assert.equal((await call('GET', '/readings')).body.total, 1);
});

test("keeps one user's readings away from another", async () => {
  const { body: mine } = await add({});
  const other = await register('ravi@example.com');

  assert.equal((await call('GET', '/readings', undefined, other)).body.total, 0);
  assert.equal((await call('GET', `/reports/daily?date=${DATE}`, undefined, other)).body.count, 0);
  const change = { date: DATE, slot: 'morning', value: 300 };
  assert.equal((await call('PUT', `/readings/${mine.id}`, change, other)).status, 404);
  assert.equal((await call('DELETE', `/readings/${mine.id}`, undefined, other)).status, 404);
  assert.equal((await call('GET', '/readings')).body.readings[0].value, 100);
});

test('splits the reading list into pages, newest first', async () => {
  for (const date of ['2026-10-13', '2026-10-15', '2026-10-14']) await add({ date });
  const { body } = await call('GET', '/readings?page=2&limit=2');
  assert.equal(body.total, 3);
  assert.deepEqual(body.readings.map((r) => r.date), ['2026-10-13']);
});

test('reports use the right dates and round the average to 1 decimal', async () => {
  await add({ date: '2026-08-31', value: 600 });
  await add({ date: '2026-09-01', value: 90 });
  await add({ date: '2026-09-30', value: 110 });
  await add({ date: '2026-10-01', value: 200 });
  await add({ date: '2026-10-15', value: 100 });
  await add({ date: '2026-10-15', value: 101, slot: 'after_dinner' });
  await add({ date: '2026-10-16', value: 599 });
  const report = async (type) => (await call('GET', `/reports/${type}?date=${DATE}`)).body;

  const { readings, ...daily } = await report('daily');
  assert.deepEqual(daily, {
    type: 'daily', from: DATE, to: DATE, highest: 101, lowest: 100, average: 100.5, count: 2,
  });
  assert.deepEqual(readings.map((r) => r.slot).sort(), ['after_dinner', 'morning']);
  assert.deepEqual(await report('month-to-date'), {
    type: 'month-to-date', from: '2026-10-01', to: DATE, highest: 200, lowest: 100, average: 133.7, count: 3,
  });
  assert.deepEqual(await report('monthly'), {
    type: 'monthly', from: '2026-09-01', to: '2026-09-30', highest: 110, lowest: 90, average: 100, count: 2,
  });
});

test('an empty report has no values', async () => {
  const { body } = await call('GET', `/reports/monthly?date=${DATE}`);
  assert.equal(body.count, 0);
  assert.equal(body.average, null);
});
