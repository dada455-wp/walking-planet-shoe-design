/**
 * Push the SQLite schema to Turso/libSQL.
 * Usage (from project root):
 *   TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:push
 *
 * Idempotent: adds IF NOT EXISTS so it is safe to run more than once.
 */
import { createClient } from '@libsql/client/web';
import { readFileSync } from 'node:fs';

const url = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL;
const authToken = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN;
if (!url) {
  console.error('Missing TURSO_DATABASE_URL. Set it in your environment first.');
  process.exit(1);
}

const client = createClient({ url, authToken });
const raw = readFileSync('drizzle/0000_portable_schema.sql', 'utf8');

// Strip full-line SQL comments first (they may contain semicolons, e.g.
// "-- Portable schema only; no records or seeds."), then split into statements.
const withoutComments = raw
  .split('\n')
  .filter((line) => !/^\s*--/.test(line))
  .join('\n');

// Split into statements; make CREATE TABLE / INDEX idempotent.
const statements = withoutComments
  .split(';')
  .map((s) => s.trim())
  .filter(Boolean)
  .map((s) => s
    .replace(/^CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ')
    .replace(/^CREATE UNIQUE INDEX /i, 'CREATE UNIQUE INDEX IF NOT EXISTS ')
    .replace(/^CREATE INDEX /i, 'CREATE INDEX IF NOT EXISTS '));

for (const sql of statements) {
  try {
    await client.execute(sql);
    console.log('OK  ', sql.slice(0, 60).replace(/\s+/g, ' '));
  } catch (error) {
    console.error('FAIL', sql.slice(0, 60).replace(/\s+/g, ' '), error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
console.log('\nSchema push complete.');
client.close();
