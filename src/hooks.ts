import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'

export function useCharts() {
  return useLiveQuery(async () => {
    const all = await db.charts.toArray()
    return all.filter((c) => !c.deleted).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }, [])
}

/** `undefined` while loading, `null` if it doesn't exist. */
export function useChart(id: string | undefined) {
  return useLiveQuery(async () => {
    if (!id) return null
    const c = await db.charts.get(id)
    return c && !c.deleted ? c : null
  }, [id])
}

export function useCheckins(chartId?: string) {
  return useLiveQuery(
    async () => {
      const rows = chartId ? await db.checkins.where('chartId').equals(chartId).toArray() : await db.checkins.toArray()
      return rows.filter((r) => !r.deleted)
    },
    [chartId],
    [],
  )
}

export function useReviews(chartId?: string) {
  return useLiveQuery(
    async () => {
      const rows = chartId ? await db.reviews.where('chartId').equals(chartId).toArray() : await db.reviews.toArray()
      return rows.filter((r) => !r.deleted).sort((a, b) => b.weekOf.localeCompare(a.weekOf))
    },
    [chartId],
    [],
  )
}

export function useSnapshots(chartId: string) {
  return useLiveQuery(
    async () => {
      const rows = await db.snapshots.where('chartId').equals(chartId).toArray()
      return rows.filter((r) => !r.deleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    [chartId],
    [],
  )
}
