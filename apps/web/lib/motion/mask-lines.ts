/**
 * Splits a heading into lines for a mask reveal.
 *
 * SplitText is a GSAP Club plugin, so this does the one thing we need by
 * hand: wrap each word in an inline-block span and let the browser's own
 * line breaking decide where lines end. The mask is applied per word with a
 * shared overflow-hidden line wrapper, so words never break mid-word and CJK
 * text (which has no spaces) still splits on its own line breaks.
 */
export function splitWords(text: string): string[] {
  return text
    .split(/(\s+)/)
    .filter((part) => part.trim().length > 0)
}

/**
 * Groups words into lines of at most `perLine` words. Purely a layout hint
 * for tests and for callers that want deterministic grouping; the rendered
 * mask uses natural line breaking instead.
 */
export function groupLines(text: string, perLine: number): string[][] {
  const words = splitWords(text)
  if (perLine <= 0) return words.map((word) => [word])
  const lines: string[][] = []
  for (let i = 0; i < words.length; i += perLine) {
    lines.push(words.slice(i, i + perLine))
  }
  return lines
}
