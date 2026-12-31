import templates from '../src/data/templates.json'
import { chartFromTemplate } from '../src/lib/chart'
import { candidatesFrom, matchSpoken } from '../src/lib/matcher'
import type { Template } from '../src/types'

const charts = (templates as Template[]).slice(0, 2).map(chartFromTemplate)
const candidates = candidatesFrom(charts)

const phrases = [
  'I went to the gym this morning and drank 2 litres of water',
  'booked my form check, meditated for 10 minutes and journaled',
  "walked 8000 steps then posted on Tuesday, didn't run",
  'I slept by 10:30 and had no caffeine after 2',
  'sent my weekly email and set up payments',
  'watched a movie',
  "I went to the gym, drank 2 litres of water and meditated for 10 minutes but didn't run",
]

for (const p of phrases) {
  const { suggestions, unmatched } = matchSpoken(p, candidates, new Set())
  console.log(`\n"${p}"`)
  for (const s of suggestions) console.log(`  ✓ ${s.cell.text}  [${s.chartTitle.slice(0, 20)} / ${s.pillarTitle}]  score=${s.score.toFixed(2)}  ← "${s.clause}"`)
  for (const u of unmatched) console.log(`  ? no match: "${u}"`)
}
