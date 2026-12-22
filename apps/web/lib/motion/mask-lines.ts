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

/** One piece of a masked heading: a masked unit or a plain whitespace run. */
export type MaskUnit = { text: string; mask: boolean }

const HAN = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/
const KANA = /[\u3040-\u30FF]/
const PUNCT = /[，。、；：？！「」『』（）〈〉《》【】…—·,.;:!?'"[\](){}%&/@#$]/
const SPACE = /\s/

/**
 * Splits a heading into animatable units (MASTER 6.2 hero title).
 *
 * - Han / kana: one character per unit, but a following punctuation mark
 *   sticks to the previous unit (`間、`, `滲。`), so a line never starts with
 *   an orphan comma or full stop.
 * - Latin: one word per unit, punctuation kept inside it (`story,`).
 * - Whitespace: its own unmasked unit, so the browser still breaks lines.
 *
 * Words are not wrapped in a shared line mask; each unit is masked on its
 * own, which is what lets the reveal spread from the centre outwards.
 */
export function splitIntoUnits(text: string): MaskUnit[] {
  const units: MaskUnit[] = []
  let word = ''
  let space = ''

  const flushWord = () => {
    if (word) {
      units.push({ text: word, mask: true })
      word = ''
    }
  }
  const flushSpace = () => {
    if (space) {
      units.push({ text: space, mask: false })
      space = ''
    }
  }

  for (const ch of Array.from(text)) {
    if (SPACE.test(ch)) {
      flushWord()
      space += ch
      continue
    }
    flushSpace()
    if (HAN.test(ch) || KANA.test(ch)) {
      flushWord()
      units.push({ text: ch, mask: true })
      continue
    }
    if (PUNCT.test(ch)) {
      if (word) {
        word += ch
        continue
      }
      const last = units[units.length - 1]
      if (last && last.mask) {
        last.text += ch
        continue
      }
      word += ch
      continue
    }
    word += ch
  }
  // A trailing whitespace run is dropped: it would only add a wrap chance.
  flushWord()
  return units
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
