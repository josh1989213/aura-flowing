/**
 * Export a Payload TS migration as a .sql file for the remote D1 database.
 *
 * Remote D1 is reached through wrangler, which only accepts .sql. D1 itself
 * executes statements with foreign keys ON, but the initial migration creates
 * child tables before their parent, so the file disables FK checks for the
 * duration of the batch (restored at the end).
 *
 * Usage:
 *   npx tsx scripts/export-migration-sql.ts <migration.ts> <out.sql>
 *   npx wrangler d1 execute aura-flowing --remote --file <out.sql>
 */
import { writeFileSync } from 'node:fs'

import { extractUpStatements } from './migration-sql'

const [migrationPath, outPath] = process.argv.slice(2)
if (!migrationPath || !outPath) {
  console.error('usage: tsx scripts/export-migration-sql.ts <migration.ts> <out.sql>')
  process.exit(1)
}

const statements = extractUpStatements(migrationPath)
const out = ['PRAGMA defer_foreign_keys = ON;', '', ...statements.map((s) => `${s};`), ''].join('\n')
writeFileSync(outPath, out, 'utf8')
console.log(`wrote ${statements.length} statements to ${outPath}`)
