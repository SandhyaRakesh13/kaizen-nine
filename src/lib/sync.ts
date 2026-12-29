import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db, getMeta, setMeta, SYNC_TABLES, type SyncTable } from '../db'
import type { Chart, SyncMeta } from '../types'
import { newId, weekCountsByCell } from './chart'
import { nowIso } from './dates'
import { onLocalChange, saveChart } from './store'
import { supabase } from './supabase'

/*
 * Local-first sync. Every record lives in IndexedDB on the device. When the user is
 * signed in, dirty rows are pushed to the `user_items` table and newer rows are pulled
 * back (last write wins, by `updatedAt`). Pulls are keyed on the server-assigned
 * `server_updated_at`, so devices with skewed clocks never miss each other's changes.
 */

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error'

let status: SyncStatus = supabase ? 'idle' : 'off'
let lastError = ''
const statusListeners = new Set<() => void>()

function setStatus(next: SyncStatus, error = '') {
  status = next
  lastError = error
  statusListeners.forEach((fn) => fn())
}

export function useSyncStatus() {
  const [, force] = useState(0)
  useEffect(() => {
    const fn = () => force((n) => n + 1)
    statusListeners.add(fn)
    return () => {
      statusListeners.delete(fn)
    }
  }, [])
  return { status, lastError }
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, ready }
}

function tableFor(kind: SyncTable) {
  return db[kind] as unknown as import('dexie').Table<SyncMeta & Record<string, unknown>, string>
}

let running: Promise<void> | null = null
let rerun = false

export function syncNow(): Promise<void> {
  if (running) {
    rerun = true
    return running
  }
  running = doSync().finally(() => {
    running = null
    if (rerun) {
      rerun = false
      void syncNow()
    }
  })
  return running
}

async function doSync() {
  if (!supabase) return
  const { data } = await supabase.auth.getSession()
  const userId = data.session?.user.id
  if (!userId) return

  setStatus('syncing')
  try {
    // First sync for this account on this device: upload everything already here.
    if ((await getMeta('syncUser')) !== userId) {
      for (const kind of SYNC_TABLES) await tableFor(kind).toCollection().modify({ dirty: 1 })
      await setMeta('syncUser', userId)
      await setMeta('lastPulled', '1970-01-01T00:00:00Z')
    }

    for (const kind of SYNC_TABLES) await push(kind, userId)
    await pull()
    setStatus('idle')
    await setMeta('lastSynced', nowIso())
  } catch (e) {
    setStatus('error', e instanceof Error ? e.message : String(e))
  }
}

async function push(kind: SyncTable, userId: string) {
  const table = tableFor(kind)
  const rows = await table.where('dirty').equals(1).toArray()
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200)
    const { error } = await supabase!.from('user_items').upsert(
      batch.map(({ dirty: _d, ...row }) => ({
        user_id: userId,
        id: row.id,
        kind,
        data: row,
        updated_at: row.updatedAt,
        deleted: !!row.deleted,
      })),
    )
    if (error) throw new Error(error.message)

    for (const row of batch) {
      // Only clear the flag if nothing changed locally while we were uploading.
      await table
        .where('id')
        .equals(row.id)
        .and((r) => r.updatedAt === row.updatedAt)
        .modify({ dirty: 0 })
    }
    if (kind === 'charts') await publishShared(batch as unknown as Chart[], userId)
  }
}

async function pull() {
  let since = (await getMeta('lastPulled')) ?? '1970-01-01T00:00:00Z'
  for (;;) {
    const { data, error } = await supabase!
      .from('user_items')
      .select('id, kind, data, updated_at, server_updated_at')
      .gt('server_updated_at', since)
      .order('server_updated_at', { ascending: true })
      .limit(500)
    if (error) throw new Error(error.message)
    if (!data?.length) break

    for (const remote of data) {
      if (!SYNC_TABLES.includes(remote.kind)) continue
      const table = tableFor(remote.kind as SyncTable)
      const local = await table.get(remote.id)
      if (!local || local.updatedAt < remote.updated_at) {
        await table.put({ ...(remote.data as SyncMeta), dirty: 0 })
      }
    }
    since = data[data.length - 1].server_updated_at
    await setMeta('lastPulled', since)
    if (data.length < 500) break
  }
}

/** Keeps the public read-only copy of shared charts up to date. */
async function publishShared(charts: Chart[], userId: string) {
  const shared = charts.filter((c) => c.shareId && !c.deleted)
  for (const chart of shared) {
    const checkins = await db.checkins.where('chartId').equals(chart.id).toArray()
    const weekCounts = Object.fromEntries(weekCountsByCell(checkins))
    const { dirty: _d, ...data } = chart
    const { error } = await supabase!.from('shared_charts').upsert({
      share_id: chart.shareId,
      owner: userId,
      chart_id: chart.id,
      data: { chart: data, weekCounts },
      updated_at: nowIso(),
    })
    if (error) throw new Error(error.message)
  }
  const removed = charts.filter((c) => c.shareId && c.deleted)
  for (const chart of removed) {
    await supabase!.from('shared_charts').delete().eq('share_id', chart.shareId!)
  }
}

export async function enableSharing(chart: Chart) {
  if (!supabase) throw new Error('Cloud is not configured')
  const shareId = chart.shareId ?? newId()
  await saveChart({ ...chart, shareId })
  await syncNow()
  return shareId
}

export async function disableSharing(chart: Chart) {
  if (!supabase || !chart.shareId) return
  await supabase.from('shared_charts').delete().eq('share_id', chart.shareId)
  await saveChart({ ...chart, shareId: undefined })
}

export async function fetchSharedChart(shareId: string) {
  if (!supabase) return null
  const { data, error } = await supabase.from('shared_charts').select('data, updated_at').eq('share_id', shareId).maybeSingle()
  if (error || !data) return null
  return data as { data: { chart: Chart; weekCounts: Record<string, number> }; updated_at: string }
}

let started = false

/** Sync on sign-in, a few seconds after local edits, and whenever the app regains focus. */
export function startAutoSync() {
  if (!supabase || started) return
  started = true
  let timer: ReturnType<typeof setTimeout> | undefined
  const schedule = (delay: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), delay)
  }
  onLocalChange(() => schedule(4000))
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') schedule(300)
  })
  window.addEventListener('focus', () => schedule(500))
  window.addEventListener('online', () => schedule(500))
}

export async function signOut() {
  if (!supabase) return
  await syncNow()
  await supabase.auth.signOut()
  await setMeta('syncUser', '')
}
