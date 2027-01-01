import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '../../..')
const CONTENT_DIRS = [join(ROOT, 'content/posts'), join(ROOT, 'content/inspirations')]

function markdownFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => join(dir, name))
}

/** Everything after the closing frontmatter delimiter is public article body. */
function publicBody(markdown: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(markdown)
  return match ? markdown.slice(match[0].length) : markdown
}

describe('published article bodies never expose repository source paths', () => {
  const files = CONTENT_DIRS.flatMap(markdownFiles)

  it('finds all bilingual articles', () => {
    expect(files.length).toBeGreaterThan(0)
    for (const dir of CONTENT_DIRS) {
      expect(markdownFiles(dir).length).toBeGreaterThan(0)
    }
  })

  for (const file of files) {
    it(`${file.slice(ROOT.length + 1)} has no source file paths in public body`, () => {
      const body = publicBody(readFileSync(file, 'utf8'))
      expect(body).not.toMatch(/apps\//)
      expect(body).not.toMatch(/filename\s*=/)
      expect(body).not.toMatch(/\.tsx?\b/)
      expect(body).not.toMatch(/\.\.\/\.\.\//)
    })
  }
})
