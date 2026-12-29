import Dexie, { type EntityTable } from 'dexie'
import type { Chart, CheckIn, Review, Snapshot } from './types'

export interface MetaRow {
  key: string
  value: string
}

export const db = new Dexie('kaizen-nine') as Dexie & {
  charts: EntityTable<Chart, 'id'>
  checkins: EntityTable<CheckIn, 'id'>
  snapshots: EntityTable<Snapshot, 'id'>
  reviews: EntityTable<Review, 'id'>
  meta: EntityTable<MetaRow, 'key'>
}

db.version(1).stores({
  charts: 'id, updatedAt, dirty',
  checkins: 'id, chartId, [chartId+cellId], date, dirty',
  snapshots: 'id, chartId, createdAt, dirty',
  reviews: 'id, chartId, weekOf, dirty',
  meta: 'key',
})

export const SYNC_TABLES = ['charts', 'checkins', 'snapshots', 'reviews'] as const
export type SyncTable = (typeof SYNC_TABLES)[number]

export async function getMeta(key: string): Promise<string | undefined> {
  return (await db.meta.get(key))?.value
}

export async function setMeta(key: string, value: string) {
  await db.meta.put({ key, value })
}

/** Ask the browser not to evict our data when the device is low on space. */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist()
    }
  } catch {
    // Not supported; data is still saved, just not guaranteed against eviction.
  }
}
