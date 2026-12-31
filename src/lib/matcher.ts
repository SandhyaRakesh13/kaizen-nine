import { isActive } from './chart'
import type { ActionCell, Chart, ColorKey } from '../types'

/* ---------- Matching spoken updates to chart actions ---------- */

const STOP_WORDS = new Set(
  'a an the to of for in on at my i im me we our and or with by it its is was were be been am are have has had did do done today tonight this that just some per every each time times week weeks day days daily morning evening night am pm got get also really very about around then so went go going finally again'.split(
    ' ',
  ),
)

const IRREGULAR: Record<string, string> = {
  ran: 'run', running: 'run', jogged: 'run', jog: 'run', jogging: 'run',
  slept: 'sleep', ate: 'eat', eaten: 'eat', drank: 'drink', drunk: 'drink',
  wrote: 'write', written: 'write', took: 'take', taken: 'take', made: 'make',
  sent: 'send', met: 'meet', spoke: 'speak', spoken: 'speak', bought: 'buy',
  paid: 'pay', gave: 'give', given: 'give', told: 'tell', left: 'leave',
  swam: 'swim', swum: 'swim', rode: 'cycle', biked: 'cycle', bike: 'cycle', biking: 'cycle',
  learnt: 'learn', thought: 'think', felt: 'feel', kept: 'keep', saw: 'see', seen: 'see',
  began: 'begin', begun: 'begin', fed: 'feed', lit: 'light', woke: 'wake', woken: 'wake',
}

/** Words that mean the same thing for tracking purposes share one canonical stem. */
const GROUPS: string[][] = [
  ['lift', 'gym', 'workout', 'train', 'weight', 'strength'],
  ['run', 'cardio'],
  ['walk', 'step'],
  ['water', 'drink', 'hydrat'],
  ['meditat', 'mindful'],
  ['journal', 'diary'],
  ['sleep', 'bed'],
  ['cycle', 'cycl', 'ride'],
  ['email', 'mail', 'newsletter'],
  ['call', 'phone'],
  ['vegetabl', 'veggi', 'salad'],
]
const CANONICAL = new Map<string, string>()
for (const g of GROUPS) for (const w of g) CANONICAL.set(w, g[0])

const NEGATION = /\b(didn'?t|did not|not|no|never|skipped|skip|missed|couldn'?t|wasn'?t|haven'?t|forgot)\b/

export function stem(raw: string) {
  const w = raw.toLowerCase()
  if (IRREGULAR[w]) return CANONICAL.get(IRREGULAR[w]) ?? IRREGULAR[w]
  let s = w
  if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3)
  else if (s.length > 4 && s.endsWith('ied')) s = `${s.slice(0, -3)}y`
  else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2)
  else if (s.length > 4 && s.endsWith('es')) s = s.slice(0, -2)
  else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1)
  if (s.length > 3 && /([b-df-hj-np-tv-z])\1$/.test(s)) s = s.slice(0, -1)
  if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1)
  return CANONICAL.get(s) ?? s
}

export function tokens(text: string) {
  const out = new Set<string>()
  for (const word of text.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').replace(/'/g, '').split(/\s+/)) {
    if (!word || STOP_WORDS.has(word) || /^\d+$/.test(word) || /^\d+(am|pm|k|km)?$/.test(word)) continue
    out.add(stem(word))
  }
  return out
}

export function splitClauses(text: string) {
  return text
    .toLowerCase()
    .split(/[,.;!?\n]|\band\b|\bthen\b|\balso\b|\bplus\b|\bbut\b|\balthough\b|\bthough\b|\bafter that\b/)
    .map((c) => c.trim())
    .filter((c) => c.length > 1)
}

export interface Candidate {
  chartId: string
  chartTitle: string
  pillarTitle: string
  color: ColorKey
  cell: ActionCell
}

export interface Suggestion extends Candidate {
  clause: string
  score: number
  /** Habit already logged for today. */
  alreadyLogged: boolean
}

export function candidatesFrom(charts: Chart[]): Candidate[] {
  return charts
    .filter((c) => !c.archived)
    .flatMap((chart) =>
      chart.pillars.flatMap((p) =>
        p.actions
          .filter((a) => isActive(a) && !(a.kind === 'task' && a.status === 'done'))
          .map((cell) => ({ chartId: chart.id, chartTitle: chart.title, pillarTitle: p.title, color: p.color, cell })),
      ),
    )
}

/** Finds the best action for each spoken phrase. Free and on-device; no AI service involved. */
export function matchSpoken(text: string, candidates: Candidate[], loggedToday: Set<string>) {
  const indexed = candidates.map((c) => ({ c, t: tokens(c.cell.text) })).filter((x) => x.t.size > 0)
  const found = new Map<string, Suggestion>()
  const unmatched: string[] = []

  for (const clause of splitClauses(text)) {
    const negated = NEGATION.test(clause)
    const said = tokens(clause)
    if (said.size === 0) continue

    let best: { c: Candidate; score: number } | null = null
    for (const { c, t } of indexed) {
      let hits = 0
      for (const w of t) if (said.has(w)) hits++
      if (hits === 0) continue
      const score = hits / t.size + (c.cell.kind === 'habit' ? 0.01 : 0)
      if (hits < 2 && score < 0.34) continue
      if (!best || score > best.score) best = { c, score }
    }

    // "didn't run" is a skip, but "no caffeine" can be the habit itself.
    if (negated && (!best || !NEGATION.test(best.c.cell.text.toLowerCase()))) continue
    if (!best) {
      unmatched.push(clause)
      continue
    }
    const prev = found.get(best.c.cell.id)
    if (!prev || prev.score < best.score) {
      found.set(best.c.cell.id, { ...best.c, clause, score: best.score, alreadyLogged: loggedToday.has(best.c.cell.id) })
    }
  }

  return { suggestions: [...found.values()].sort((a, b) => b.score - a.score), unmatched }
}
