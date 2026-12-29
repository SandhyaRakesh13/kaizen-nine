import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { PILLAR_COLORS, COLOR_CLASSES } from '../lib/colors'
import { formatDate, toDateKey, weekDateKeys } from '../lib/dates'
import { toggleCheckIn, updateCell, updateChart } from '../lib/store'
import type { CellStatus, Chart } from '../types'
import { Button, Field, inputClass, Modal } from './ui'

const STATUSES: { value: CellStatus; label: string; hint: string }[] = [
  { value: 'todo', label: 'To do', hint: 'Not started' },
  { value: 'doing', label: 'Doing', hint: 'In progress' },
  { value: 'done', label: 'Done', hint: 'Completed' },
  { value: 'paused', label: 'Paused', hint: 'Not counted for now' },
]

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

export function CellSheet({ chart, p, a, onClose }: { chart: Chart; p: number; a: number; onClose: () => void }) {
  const pillar = chart.pillars[p]
  const cell = pillar.actions[a]
  const checkins = useLiveQuery(
    () => db.checkins.where('[chartId+cellId]').equals([chart.id, cell.id]).filter((c) => !c.deleted).toArray(),
    [chart.id, cell.id],
    [],
  )
  const checked = new Set(checkins.map((c) => c.date))
  const week = weekDateKeys()
  const today = toDateKey()
  const target = cell.weeklyTarget ?? 3
  const weekCount = week.filter((d) => checked.has(d)).length
  const patch = (change: Parameters<typeof updateCell>[2]) => updateCell(chart.id, cell.id, change)

  return (
    <Modal open onClose={onClose} title={pillar.title ? `${pillar.title} · action` : 'Action'}>
      <div className="space-y-5">
        <Field label="What will you do?">
          <input className={inputClass} defaultValue={cell.text} onChange={(e) => patch({ text: e.target.value.trim() })} placeholder="e.g. lift 3 times a week" />
        </Field>

        <div>
          <span className="block text-sm font-bold mb-1">Type</span>
          <div className="grid grid-cols-2 gap-2">
            {(['task', 'habit'] as const).map((k) => (
              <button
                key={k}
                onClick={() => patch({ kind: k, weeklyTarget: k === 'habit' ? target : undefined })}
                className={`rounded-xl border-2 px-3 py-2 text-left cursor-pointer ${cell.kind === k ? 'border-berry bg-berry/5' : 'border-line'}`}
              >
                <span className="block font-bold">{k === 'task' ? 'One-time task' : 'Repeating habit'}</span>
                <span className="block text-xs text-muted">{k === 'task' ? 'Done once, e.g. "set up payments"' : 'Done every week, e.g. "post every Tuesday"'}</span>
              </button>
            ))}
          </div>
        </div>

        {cell.kind === 'habit' ? (
          <div className="rounded-2xl bg-paper p-4">
            <div className="flex items-center justify-between">
              <span className="font-bold">This week</span>
              <span className="text-sm font-bold text-berry">
                {weekCount} / {target} {weekCount >= target ? '· on track 🎉' : ''}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {week.map((d, i) => {
                const on = checked.has(d)
                const future = d > today
                return (
                  <button
                    key={d}
                    disabled={future}
                    onClick={() => toggleCheckIn(chart.id, cell.id, d)}
                    aria-pressed={on}
                    aria-label={`${formatDate(d, { weekday: 'long' })}${on ? ', done' : ''}`}
                    className={`flex aspect-square flex-col items-center justify-center rounded-xl border-2 text-xs font-bold cursor-pointer disabled:cursor-default disabled:opacity-40 ${
                      on ? 'border-berry bg-berry text-white' : 'border-line bg-white'
                    } ${d === today ? 'ring-2 ring-berry/30' : ''}`}
                  >
                    {DAY_LABELS[i]}
                    <span className="text-[10px] font-semibold opacity-80">{on ? '✓' : d.slice(8)}</span>
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-sm">Goal: times per week</span>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => patch({ weeklyTarget: Math.max(1, target - 1) })} aria-label="Fewer">−</Button>
                <span className="w-6 text-center font-extrabold">{target}</span>
                <Button size="sm" onClick={() => patch({ weeklyTarget: Math.min(7, target + 1) })} aria-label="More">+</Button>
              </div>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={cell.status === 'paused'} onChange={(e) => patch({ status: e.target.checked ? 'paused' : 'doing' })} />
              Pause this habit (not counted in progress)
            </label>
          </div>
        ) : (
          <div>
            <span className="block text-sm font-bold mb-1">Status</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => patch({ status: s.value })}
                  className={`rounded-xl border-2 px-2 py-2 cursor-pointer ${cell.status === s.value ? 'border-berry bg-berry/5' : 'border-line'}`}
                >
                  <span className="block font-bold">{s.label}</span>
                  <span className="block text-[11px] text-muted">{s.hint}</span>
                </button>
              ))}
            </div>
            {cell.completedAt && <p className="mt-2 text-xs text-muted">Completed {formatDate(cell.completedAt)}</p>}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Due date (optional)">
            <input type="date" className={inputClass} value={cell.dueDate ?? ''} onChange={(e) => patch({ dueDate: e.target.value || undefined })} />
          </Field>
        </div>
        <Field label="Notes (optional)">
          <textarea className={inputClass} rows={2} defaultValue={cell.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Anything that helps you do it" />
        </Field>

        <div className="flex justify-end">
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  )
}

export function PillarSheet({ chart, p, onClose }: { chart: Chart; p: number; onClose: () => void }) {
  const pillar = chart.pillars[p]
  const save = (patch: Partial<typeof pillar>) =>
    updateChart(chart.id, (c) => ({ ...c, pillars: c.pillars.map((x, i) => (i === p ? { ...x, ...patch } : x)) }))

  return (
    <Modal open onClose={onClose} title="Area details">
      <div className="space-y-4">
        <Field label="Area name">
          <input className={inputClass} defaultValue={pillar.title} onChange={(e) => save({ title: e.target.value.trim() })} />
        </Field>
        <div>
          <span className="block text-sm font-bold mb-1">Colour</span>
          <div className="flex flex-wrap gap-2">
            {PILLAR_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => save({ color })}
                aria-label={color}
                className={`h-9 w-9 rounded-full border-2 cursor-pointer ${COLOR_CLASSES[color].fill} ${pillar.color === color ? 'border-ink' : 'border-transparent'}`}
              />
            ))}
          </div>
        </div>
        <Field label="How will I know this area is done? (optional)">
          <textarea className={inputClass} rows={2} defaultValue={pillar.doneWhen} onChange={(e) => save({ doneWhen: e.target.value })} />
        </Field>
        <Field label="Why does this area matter? (optional)">
          <textarea className={inputClass} rows={2} defaultValue={pillar.why} onChange={(e) => save({ why: e.target.value })} />
        </Field>
        <div className="flex justify-end">
          <Button variant="primary" onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  )
}
