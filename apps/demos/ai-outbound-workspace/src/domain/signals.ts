/** Signal confidence decays with age; drops to zero past 90 days. */
export function decaySignal(base: number, ageDays: number): number {
  if (ageDays >= 90) return 0
  return Math.max(0, Math.round(base * (1 - ageDays / 90)))
}

export function signalScore(value: number, ageDays: number, confidence: number): number {
  return Math.round((value * decaySignal(100, ageDays) * confidence) / 10000)
}
