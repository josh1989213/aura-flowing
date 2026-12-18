/**
 * Reading time (decideLogs/08-content-model.md: derived, never stored).
 *
 * A CJK glyph carries roughly the information of two Latin characters, so
 * Chinese counts double. 230 "words" per minute is a common reading speed
 * for mixed technical prose; the result is rounded up and floored at 1.
 */
const WORDS_PER_MINUTE = 230

export function countWords(text: string): number {
  const cjk = (text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g) ?? []).length
  const latin = text
    .replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length
  return cjk * 2 + latin
}

export function readingTime(text: string): number {
  return Math.max(1, Math.ceil(countWords(text) / WORDS_PER_MINUTE))
}
