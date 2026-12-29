import { Router } from 'express';
import { pool } from './db.js';
import { HttpError, parseDate } from './validation.js';

const router = Router();

export function reportRange(type, date) {
  const [year, month] = date.split('-').map(Number);
  const iso = (...parts) => new Date(Date.UTC(...parts)).toISOString().slice(0, 10);

  switch (type) {
    case 'daily':
      return { from: date, to: date };
    case 'month-to-date':
      return { from: iso(year, month - 1, 1), to: date };
    case 'monthly':
      return { from: iso(year, month - 2, 1), to: iso(year, month - 1, 0) };
    default:
      return null;
  }
}

router.get('/:type', async (req, res) => {
  const range = reportRange(req.params.type, parseDate(req.query.date));
  if (!range) throw new HttpError(404, 'Report not found.');

  const params = [req.userId, range.from, range.to];
  const { rows } = await pool.query(
    `SELECT max(value) AS highest, min(value) AS lowest,
            round(avg(value), 1)::float8 AS average, count(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    params,
  );
  const report = { type: req.params.type, ...range, ...rows[0] };

  if (req.params.type === 'daily') {
    const list = await pool.query(
      `SELECT id, reading_date AS date, slot, value FROM readings
       WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
      params,
    );
    report.readings = list.rows;
  }

  res.json(report);
});

export default router;
