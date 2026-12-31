import { db } from '../db'
import type { ActionCell, Chart, CheckIn, Review, Snapshot, SyncMeta } from '../types'
import { newId } from './chart'
import { daysBetween, nowIso, toDateKey } from './dates'

type Listener = () => void
const changeListeners = new Set<Listener>()

/** Lets the sync engine know there is something new to push. */
export function onLocalChange(fn: Listener) {
  changeListeners.add(fn)
  return () => changeListeners.delete(fn)
}

function touched() {
  changeListeners.forEach((fn) => fn())
}

function stamp<T extends object>(row: T): T & { updatedAt: string; dirty: 1 } {
  return { ...row, updatedAt: nowIso(), dirty: 1 }
}

export async function saveChart(chart: Chart) {
  await db.charts.put(stamp(chart))
  touched()
}

export async function updateChart(id: string, change: (c: Chart) => Chart) {
  const current = await db.charts.get(id)
  if (!current) return
  await saveChart(change(current))
}

export async function updateCell(chartId: string, cellId: string, patch: Partial<ActionCell>) {
  await updateChart(chartId, (c) => ({
    ...c,
    pillars: c.pillars.map((p) => ({
      ...p,
      actions: p.actions.map((a) => {
        if (a.id !== cellId) return a
        const next = { ...a, ...patch }
        if (patch.status === 'done' && a.status !== 'done') next.completedAt = nowIso()
        if (patch.status && patch.status !== 'done') next.completedAt = undefined
        return next
      }),
    })),
  }))
}

export type TextTarget = { type: 'title' } | { type: 'pillar'; p: number } | { type: 'action'; p: number; a: number }

export async function setChartText(chartId: string, target: TextTarget, text: string) {
  await updateChart(chartId, (c) => {
    if (target.type === 'title') return { ...c, title: text }
    const pillars = c.pillars.map((p, i) => {
      if (i !== target.p) return p
      if (target.type === 'pillar') return { ...p, title: text }
      return { ...p, actions: p.actions.map((a, j) => (j === target.a ? { ...a, text } : a)) }
    })
    return { ...c, pillars }
  })
}

export async function deleteChart(id: string) {
  await db.transaction('rw', [db.charts, db.checkins, db.snapshots, db.reviews], async () => {
    const chart = await db.charts.get(id)
    if (chart) await db.charts.put(stamp({ ...chart, deleted: true }))
    for (const table of [db.checkins, db.snapshots, db.reviews] as unknown as import('dexie').Table<SyncMeta & { chartId: string }, string>[]) {
      const rows = await table.where('chartId').equals(id).toArray()
      await table.bulkPut(rows.map((r) => stamp({ ...r, deleted: true })))
    }
  })
  touched()
}

export async function toggleCheckIn(chartId: string, cellId: string, date = toDateKey()) {
  await db.transaction('rw', db.checkins, async () => {
    const existing = (await db.checkins.where('[chartId+cellId]').equals([chartId, cellId]).toArray()).find(
      (c) => c.date === date && !c.deleted,
    )
    if (existing) {
      await db.checkins.put(stamp({ ...existing, deleted: true }))
    } else {
      const row: CheckIn = { id: newId(), chartId, cellId, date, updatedAt: nowIso() }
      await db.checkins.put(stamp(row))
    }
  })
  touched()
}

/** Unlike toggleCheckIn, safe to call when the user only ever means "yes, I did it". */
export async function setCheckIn(chartId: string, cellId: string, on: boolean, date = toDateKey()) {
  await db.transaction('rw', db.checkins, async () => {
    const existing = (await db.checkins.where('[chartId+cellId]').equals([chartId, cellId]).toArray()).find(
      (c) => c.date === date && !c.deleted,
    )
    if (on && !existing) await db.checkins.put(stamp({ id: newId(), chartId, cellId, date, updatedAt: nowIso() } as CheckIn))
    if (!on && existing) await db.checkins.put(stamp({ ...existing, deleted: true }))
  })
  touched()
}

export async function createSnapshot(chart: Chart, label: string, auto = false) {
  const { dirty: _dirty, ...data } = chart
  const row: Snapshot = { id: newId(), chartId: chart.id, label, createdAt: nowIso(), data: data as Chart, auto, updatedAt: nowIso() }
  await db.snapshots.put(stamp(row))
  touched()
  return row
}

/** Keeps a monthly history without the user having to remember. */
export async function autoSnapshotIfDue(chart: Chart) {
  const snaps = (await db.snapshots.where('chartId').equals(chart.id).toArray()).filter((s) => !s.deleted)
  const latest = snaps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const lastTime = latest ? new Date(latest.createdAt) : new Date(chart.createdAt)
  if (daysBetween(lastTime, new Date()) >= 30) {
    const label = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    await createSnapshot(chart, `Monthly snapshot · ${label}`, true)
  }
}

export async function deleteSnapshot(snap: Snapshot) {
  await db.snapshots.put(stamp({ ...snap, deleted: true }))
  touched()
}

export async function restoreSnapshot(snap: Snapshot) {
  const current = await db.charts.get(snap.chartId)
  if (current) await createSnapshot(current, 'Before restoring an older version', true)
  await saveChart({ ...snap.data, id: snap.chartId, deleted: false, shareId: current?.shareId })
}

export async function saveReview(review: Omit<Review, 'id' | 'updatedAt' | 'createdAt'> & { id?: string }) {
  const row: Review = { ...review, id: review.id ?? newId(), createdAt: nowIso(), updatedAt: nowIso() }
  await db.reviews.put(stamp(row))
  touched()
  return row
}
