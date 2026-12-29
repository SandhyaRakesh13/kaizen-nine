import { useState } from 'react'
import { MandalaGrid } from '../../components/MandalaGrid'
import { Button, Modal, inputClass } from '../../components/ui'
import { useSnapshots } from '../../hooks'
import { filledCount } from '../../lib/chart'
import { formatDate } from '../../lib/dates'
import { createSnapshot, deleteSnapshot, restoreSnapshot } from '../../lib/store'
import type { Chart, Snapshot } from '../../types'

export function HistoryTab({ chart }: { chart: Chart }) {
  const snapshots = useSnapshots(chart.id)
  const [label, setLabel] = useState('')
  const [viewing, setViewing] = useState<Snapshot | null>(null)

  const save = async () => {
    await createSnapshot(chart, label.trim() || `Snapshot · ${formatDate(new Date().toISOString())}`)
    setLabel('')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Save this version</h2>
        <p className="text-sm text-muted">
          Snapshots let you look back at how your plan changed. One is saved automatically every month and after each weekly review.
        </p>
        <div className="mt-4 flex gap-2">
          <input className={inputClass} placeholder="Name (optional), e.g. Before changing my routine" value={label} onChange={(e) => setLabel(e.target.value)} />
          <Button variant="primary" onClick={save}>Save</Button>
        </div>
      </div>

      <ol className="mt-6 space-y-3">
        {snapshots.length === 0 && <p className="text-center text-muted">No snapshots yet.</p>}
        {snapshots.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
            <div>
              <p className="font-bold">{s.label}</p>
              <p className="text-xs text-muted">
                {new Date(s.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} · {filledCount(s.data)} boxes filled
                {s.auto ? ' · automatic' : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setViewing(s)}>View</Button>
              <Button
                size="sm"
                onClick={() => confirm('Replace your current chart with this version? Your current chart will be saved as a snapshot first.') && restoreSnapshot(s)}
              >
                Restore
              </Button>
              <Button size="sm" variant="ghost" onClick={() => confirm('Delete this snapshot?') && deleteSnapshot(s)} aria-label="Delete snapshot">
                🗑
              </Button>
            </div>
          </li>
        ))}
      </ol>

      {viewing && (
        <Modal open wide onClose={() => setViewing(null)} title={viewing.label}>
          <MandalaGrid chart={viewing.data} mode="view" weekCounts={new Map()} />
        </Modal>
      )}
    </div>
  )
}
