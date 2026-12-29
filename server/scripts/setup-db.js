import { createTables, pool } from '../src/db.js';

await createTables();
await pool.end();
console.log('Tables are ready.');
