import type { NodeId, TerminalLine } from './types'

export type TerminalInput = {
  runId: string
  rawCount: number
  uniqueCount: number
  qualifiedCount: number
  blockedCount: number
  activeNode: NodeId
  company: string
  score: number
  breakdown: string
}

function ts(i: number): string {
  return `00:${String(12 + i).padStart(2, '0')}.${String((i * 73) % 1000).padStart(3, '0')}`
}

/** Project workflow state into clickable terminal log lines (one per stage). */
export function buildTerminalLines(input: TerminalInput): TerminalLine[] {
  const entries: Omit<TerminalLine, 'id' | 'ts'>[] = [
    { node: 'icp', level: 'info', text: `icp_v14 loaded · 4 firmographics · run ${input.runId}` },
    { node: 'dedupe', level: 'info', text: `dedupe: ${input.rawCount} candidates → ${input.uniqueCount} unique accounts` },
    { node: 'enrich', level: 'info', text: `enrich: role · headcount · buying signal verified` },
    { node: 'score', level: 'ok', text: `scoring_v2.4 top account ${input.company} · ${input.breakdown}` },
    { node: 'suppression', level: 'warn', text: `compliance gate: ${input.qualifiedCount} qualified · ${input.blockedCount} suppressed` },
    { node: 'draft', level: 'info', text: `drafts generated with evidence lines · 3 tones available` },
    { node: 'approval', level: 'gate', text: `HUMAN APPROVAL GATE · awaiting decision for ${input.company} (score ${input.score})` },
    { node: 'delivery', level: 'ok', text: `delivery queue synced · reply signal feeds scoring advisory` },
  ]
  return entries.map((e, i) => ({ ...e, id: `${input.runId}-${i}`, ts: ts(i) }))
}
