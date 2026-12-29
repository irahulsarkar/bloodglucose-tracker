import { Router } from 'express';
import { pool } from './db.js';
import { HttpError, SLOTS, parseReading } from './validation.js';

const router = Router();

const UNIQUE_VIOLATION = '23505';

router.param('id', (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) throw new HttpError(404, 'Reading not found.');
  next();
});

function duplicateError(slot) {
  const article = slot === 'morning' ? 'a' : 'an';
  return new HttpError(409, `You already have ${article} ${SLOTS[slot]} reading for this date.`);
}

async function checkDay(userId, { date, slot }, ignoreId = null) {
  const { rows } = await pool.query(
    `SELECT slot FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3::int`,
    [userId, date, ignoreId],
  );
  if (rows.length >= 4) throw new HttpError(409, 'You can add only 4 readings per day.');
  if (rows.some((row) => row.slot === slot)) throw duplicateError(slot);
}

async function save(slot, sql, params) {
  try {
    const { rows } = await pool.query(sql, params);
    return rows[0];
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) throw duplicateError(slot);
    throw error;
  }
}

function positiveInt(input, fallback, max) {
  return /^[1-9]\d{0,8}$/.test(input) ? Math.min(Number(input), max) : fallback;
}

router.get('/', async (req, res) => {
  const limit = positiveInt(req.query.limit, 20, 100);
  const page = positiveInt(req.query.page, 1, 1_000_000);

  const [list, count] = await Promise.all([
    pool.query(
      `SELECT id, reading_date AS date, slot, value FROM readings
       WHERE user_id = $1
       ORDER BY reading_date DESC,
                array_position(ARRAY['morning', 'after_breakfast', 'after_lunch', 'after_dinner'], slot)
       LIMIT $2 OFFSET $3`,
      [req.userId, limit, (page - 1) * limit],
    ),
    pool.query('SELECT count(*)::int AS total FROM readings WHERE user_id = $1', [req.userId]),
  ]);

  res.json({ readings: list.rows, page, limit, total: count.rows[0].total });
});

router.post('/', async (req, res) => {
  const reading = parseReading(req.body);
  await checkDay(req.userId, reading);
  const created = await save(
    reading.slot,
    `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)
     RETURNING id, reading_date AS date, slot, value`,
    [req.userId, reading.date, reading.slot, reading.value],
  );
  res.status(201).json(created);
});

router.put('/:id', async (req, res) => {
  const reading = parseReading(req.body);
  await checkDay(req.userId, reading, req.params.id);
  const updated = await save(
    reading.slot,
    `UPDATE readings SET reading_date = $3, slot = $4, value = $5
     WHERE id = $1 AND user_id = $2
     RETURNING id, reading_date AS date, slot, value`,
    [req.params.id, req.userId, reading.date, reading.slot, reading.value],
  );
  if (!updated) throw new HttpError(404, 'Reading not found.');
  res.json(updated);
});

router.delete('/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.userId,
  ]);
  if (!rowCount) throw new HttpError(404, 'Reading not found.');
  res.status(204).end();
});

export default router;
