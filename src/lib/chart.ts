import { nanoid } from 'nanoid'
import type { ActionCell, Chart, CheckIn, Pillar, Template } from '../types'
import { PILLAR_COLORS } from './colors'
import { nowIso, weekDateKeys } from './dates'

/** Grid positions 0..8 (row-major) that surround the centre (position 4). */
export const RING_POSITIONS = [0, 1, 2, 3, 5, 6, 7, 8] as const

export function newId() {
  return nanoid(12)
}

export function emptyAction(): ActionCell {
  return { id: newId(), text: '', kind: 'task', status: 'todo' }
}

export function emptyPillar(index: number): Pillar {
  return {
    id: newId(),
    title: '',
    color: PILLAR_COLORS[index % PILLAR_COLORS.length],
    actions: Array.from({ length: 8 }, emptyAction),
  }
}

export function emptyChart(title = ''): Chart {
  const now = nowIso()
  return {
    id: newId(),
    title,
    reflection: { doneWhen: '', why: '', strengths: '' },
    pillars: Array.from({ length: 8 }, (_, i) => emptyPillar(i)),
    createdAt: now,
    updatedAt: now,
    dirty: 1,
  }
}

export function chartFromTemplate(t: Template): Chart {
  const chart = emptyChart(t.chart.title)
  chart.reflection = { ...t.chart.reflection }
  chart.pillars = chart.pillars.map((p, i) => {
    const src = t.chart.pillars[i]
    if (!src) return p
    return {
      ...p,
      title: src.title,
      color: src.color,
      actions: p.actions.map((a, j) => {
        const s = src.actions[j]
        if (!s) return a
        return {
          ...a,
          text: s.text,
          kind: s.kind ?? 'task',
          weeklyTarget: s.kind === 'habit' ? (s.weeklyTarget ?? 3) : undefined,
        }
      }),
    }
  })
  return chart
}

/** A deep copy with fresh ids, for "duplicate goal". */
export function cloneChart(src: Chart): Chart {
  const chart = emptyChart(`${src.title} (copy)`)
  chart.reflection = { ...src.reflection }
  chart.targetDate = src.targetDate
  chart.pillars = src.pillars.map((p) => ({
    ...p,
    id: newId(),
    actions: p.actions.map((a) => ({ ...a, id: newId(), status: 'todo' as const, completedAt: undefined })),
  }))
  return chart
}

export function isActive(cell: ActionCell) {
  return cell.text.trim() !== '' && cell.status !== 'paused'
}

/** Check-ins for each habit cell during the current week. */
export function weekCountsByCell(checkins: CheckIn[], now = new Date()) {
  const week = new Set(weekDateKeys(now))
  const counts = new Map<string, number>()
  for (const c of checkins) {
    if (c.deleted || !week.has(c.date)) continue
    counts.set(c.cellId, (counts.get(c.cellId) ?? 0) + 1)
  }
  return counts
}

/** 0..1 score for one cell: tasks are done or not; habits are this week's check-ins against the weekly target. */
export function cellScore(cell: ActionCell, weekCounts: Map<string, number>) {
  if (cell.kind === 'habit') {
    const target = Math.max(1, cell.weeklyTarget ?? 3)
    return Math.min(1, (weekCounts.get(cell.id) ?? 0) / target)
  }
  if (cell.status === 'done') return 1
  if (cell.status === 'doing') return 0.25
  return 0
}

export interface Progress {
  percent: number
  done: number
  doing: number
  todo: number
  habits: number
  habitsOnTrack: number
  active: number
}

export function pillarProgress(pillar: Pillar, weekCounts: Map<string, number>): Progress {
  const active = pillar.actions.filter(isActive)
  const p: Progress = { percent: 0, done: 0, doing: 0, todo: 0, habits: 0, habitsOnTrack: 0, active: active.length }
  let score = 0
  for (const cell of active) {
    score += cellScore(cell, weekCounts)
    if (cell.kind === 'habit') {
      p.habits++
      if (cellScore(cell, weekCounts) >= 1) p.habitsOnTrack++
    } else if (cell.status === 'done') p.done++
    else if (cell.status === 'doing') p.doing++
    else p.todo++
  }
  p.percent = active.length ? Math.round((score / active.length) * 100) : 0
  return p
}

export function chartProgress(chart: Chart, weekCounts: Map<string, number>): Progress {
  const total: Progress = { percent: 0, done: 0, doing: 0, todo: 0, habits: 0, habitsOnTrack: 0, active: 0 }
  let score = 0
  for (const pillar of chart.pillars) {
    const p = pillarProgress(pillar, weekCounts)
    total.done += p.done
    total.doing += p.doing
    total.todo += p.todo
    total.habits += p.habits
    total.habitsOnTrack += p.habitsOnTrack
    total.active += p.active
    score += (p.percent / 100) * p.active
  }
  total.percent = total.active ? Math.round((score / total.active) * 100) : 0
  return total
}

export function filledCount(chart: Chart) {
  let n = chart.title.trim() ? 1 : 0
  for (const p of chart.pillars) {
    if (p.title.trim()) n++
    for (const a of p.actions) if (a.text.trim()) n++
  }
  return n
}
