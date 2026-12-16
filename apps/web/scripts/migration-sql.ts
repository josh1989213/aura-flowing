/**
 * Shared helper: turn a Payload TS migration into plain SQL statements.
 *
 * Payload owns the migration format (`db.run(sql\`...\`)` inside a TS file),
 * but wrangler only understands .sql files. Only the up() body is used:
 * down() drops the same tables and would undo the migration.
 */
import { readFileSync } from 'node:fs'

export function extractUpStatements(migrationPath: string): string[] {
  const source = readFileSync(migrationPath, 'utf8')
  const upStart = source.indexOf('export async function up')
  const downStart = source.indexOf('export async function down')
  if (upStart === -1) throw new Error(`no up() function found in ${migrationPath}`)

  const upBody = source.slice(upStart, downStart === -1 ? undefined : downStart)
  // SQL identifiers are backticked (`_parent_id`), so the closing delimiter is
  // the LAST `\`)` of each db.run(sql`...`) call, not the first.
  const segments = upBody.split('db.run(sql`').slice(1)
  const statements: string[] = []

  for (const segment of segments) {
    const end = segment.lastIndexOf('`)')
    if (end === -1) continue
    const sqlText = segment
      .slice(0, end)
      .replace(/\\`/g, '`')
      .trim()
      .replace(/;+$/, '')
    if (sqlText) statements.push(sqlText)
  }

  if (statements.length === 0) throw new Error(`no db.run(sql\`) statements found in ${migrationPath}`)
  return statements
}
