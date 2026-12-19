/**
 * Minimal frontmatter reader for the content/ files (no YAML dependency).
 *
 * Supported syntax, one key per line, inside a leading `---` block:
 *   key: value              plain scalar (quoted or not)
 *   key: [a, b]             inline list
 *   key:                     block list
 *     - a
 *     - b
 *
 * Values stay strings (or string[]) on purpose: content files are authored
 * by hand, and coercing `featured: "false"` to a boolean would be a trap.
 */
export type Frontmatter = Record<string, string | string[]>

function parseScalar(raw: string): string {
  const value = raw.trim()
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
  }
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1)
  }
  return value
}

export function parseFrontmatter(source: string): { data: Frontmatter; body: string } {
  const normalized = source.replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) {
    return { data: {}, body: normalized }
  }

  const end = normalized.indexOf('\n---', 3)
  if (end === -1) {
    return { data: {}, body: normalized }
  }

  const block = normalized.slice(4, end)
  const body = normalized.slice(end + 4).replace(/^\n/, '')
  const data: Frontmatter = {}

  let listKey: string | null = null
  for (const line of block.split('\n')) {
    const item = /^\s+-\s+(.*)$/.exec(line)
    if (item && listKey) {
      const current = data[listKey]
      const list = Array.isArray(current) ? current : []
      data[listKey] = [...list, parseScalar(item[1])]
      continue
    }

    const pair = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line)
    if (!pair) continue
    const [, key, raw] = pair
    if (raw.trim() === '') {
      data[key] = []
      listKey = key
      continue
    }
    listKey = null
    if (raw.trim().startsWith('[') && raw.trim().endsWith(']')) {
      data[key] = raw
        .trim()
        .slice(1, -1)
        .split(',')
        .map((part) => parseScalar(part))
        .filter(Boolean)
    } else {
      data[key] = parseScalar(raw)
    }
  }

  return { data, body }
}

export function asString(value: string | string[] | undefined): string | undefined {
  if (value === undefined) return undefined
  return Array.isArray(value) ? value[0] : value
}

export function asList(value: string | string[] | undefined): string[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value]
}

export function asBoolean(value: string | string[] | undefined, fallback = false): boolean {
  const raw = asString(value)?.toLowerCase()
  if (raw === undefined) return fallback
  return raw === 'true' || raw === '1' || raw === 'yes'
}
