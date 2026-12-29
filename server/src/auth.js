import bcrypt from 'bcrypt';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { HttpError, parseSignup } from './validation.js';

export const BCRYPT_ROUNDS = 10;

const router = Router();

function session(user) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: '7d',
  });
  return { token, user: { name: user.name, email: user.email } };
}

router.post('/register', async (req, res) => {
  const { name, email, password } = parseSignup(req.body);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email`,
    [name, email, passwordHash],
  );
  if (!rows[0]) throw new HttpError(409, 'An account with this email already exists.');

  res.status(201).json(session(rows[0]));
});

router.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }

  res.json(session(user));
});

export function requireLogin(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  try {
    req.userId = Number(jwt.verify(token, process.env.JWT_SECRET).sub);
  } catch {
    throw new HttpError(401, 'Please log in to continue.');
  }
  next();
}

export default router;
