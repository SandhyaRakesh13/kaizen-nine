import { db, SYNC_TABLES } from '../db'
import type { SyncMeta } from '../types'
import { toDateKey } from './dates'

const FORMAT = 'kaizen-nine-backup'

export async function exportBackup() {
  const payload: Record<string, unknown> = { format: FORMAT, version: 1, exportedAt: new Date().toISOString() }
  for (const kind of SYNC_TABLES) {
    payload[kind] = (await db[kind].toArray()).filter((r) => !r.deleted).map(({ dirty: _d, ...r }) => r)
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `kaizen-nine-backup-${toDateKey()}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Merges a backup into this device. Newer versions of the same record win. */
export async function importBackup(file: File) {
  const payload = JSON.parse(await file.text())
  if (payload?.format !== FORMAT) throw new Error('This file is not a Kaizen Nine backup.')
  let imported = 0
  for (const kind of SYNC_TABLES) {
    const rows = (payload[kind] ?? []) as SyncMeta[]
    const table = db[kind] as unknown as import('dexie').Table<SyncMeta, string>
    for (const row of rows) {
      const local = await table.get(row.id)
      if (!local || local.updatedAt < row.updatedAt) {
        await table.put({ ...row, dirty: 1 })
        imported++
      }
    }
  }
  return imported
}
