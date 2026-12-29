import { readFile } from 'node:fs/promises';
import pg from 'pg';

pg.types.setTypeParser(pg.types.builtins.DATE, (text) => text);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function createTables() {
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
}
