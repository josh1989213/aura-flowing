/**
 * Apply a Payload TS migration to the local D1 database.
 *
 * wrangler only understands .sql files, and D1 executes a file's statements
 * with foreign keys ON -- the initial migration creates a child table before
 * its parent, so it cannot be replayed through wrangler.
 *
 * This script applies the migration's SQL to the local Miniflare D1 SQLite
 * file with foreign keys disabled (what Payload's own migrator does), and
 * records the migration in `payload_migrations` so Payload never re-runs it.
 *
 * For the remote database, run `npx tsx scripts/export-migration-sql.ts`
 * and apply the .sql file with `wrangler d1 execute --remote --file`.
 *
 * Usage: npx tsx scripts/apply-migration.ts <migration.ts>
 */
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

import { extractUpStatements } from './migration-sql'

const [migrationPath] = process.argv.slice(2)
if (!migrationPath) {
  console.error('usage: tsx scripts/apply-migration.ts <migration.ts>')
  process.exit(1)
}

const d1Dir = path.resolve('.wrangler/state/v3/d1/miniflare-D1DatabaseObject')
const dbFile = readdirSync(d1Dir).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')
if (!dbFile) {
  console.error('no local D1 database found under', d1Dir, '- run wrangler first')
  process.exit(1)
}

const statements = extractUpStatements(migrationPath)
const db = new DatabaseSync(path.join(d1Dir, dbFile))
db.exec('PRAGMA foreign_keys = OFF;')

try {
  db.exec('BEGIN;')
  for (const statement of statements) db.exec(statement)
  const name = path.basename(migrationPath).replace(/\.ts$/, '')
  db.prepare(
    'INSERT INTO payload_migrations (name, batch, updated_at, created_at) VALUES (?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)'
  ).run(name, 1)
  db.exec('COMMIT;')
  console.log(`applied ${statements.length} statements from ${name}`)
} catch (err) {
  db.exec('ROLLBACK;')
  throw err
} finally {
  db.exec('PRAGMA foreign_keys = ON;')
  db.close()
}
