import bcrypt from 'bcrypt';
import { BCRYPT_ROUNDS } from '../src/auth.js';
import { createTables, pool } from '../src/db.js';
import { today } from '../src/validation.js';

const DEMO = { name: 'Ridhi', email: 'demo@sweety.test', password: 'demo1234' };
const DAYS = 62;
const TYPICAL = { morning: 105, after_breakfast: 150, after_lunch: 160, after_dinner: 145 };

await createTables();

const { rows } = await pool.query(
  `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
   ON CONFLICT (email) DO UPDATE SET name = $1, password_hash = $3
   RETURNING id`,
  [DEMO.name, DEMO.email, await bcrypt.hash(DEMO.password, BCRYPT_ROUNDS)],
);
const userId = rows[0].id;
await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

let count = 0;
for (let daysAgo = 0; daysAgo < DAYS; daysAgo++) {
  const day = new Date(`${today()}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - daysAgo);

  for (const [index, slot] of Object.keys(TYPICAL).entries()) {
    const laterToday = daysAgo === 0 && index > 1;
    const missed = (daysAgo * 4 + index) % 11 === 10;
    if (laterToday || missed) continue;

    const variation = ((daysAgo * 37 + index * 23) % 51) - 25;
    await pool.query(
      'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
      [userId, day.toISOString().slice(0, 10), slot, TYPICAL[slot] + variation],
    );
    count++;
  }
}

await pool.end();
console.log(`Added ${count} readings. Log in with ${DEMO.email} / ${DEMO.password}`);
