import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink, EmptyState } from '../components/ui'
import { VoiceCheckIn } from '../components/VoiceCheckIn'
import { useCharts, useCheckins } from '../hooks'
import { isActive, weekCountsByCell } from '../lib/chart'
import { COLOR_CLASSES } from '../lib/colors'
import { formatDate, toDateKey } from '../lib/dates'
import { setCheckIn, updateCell } from '../lib/store'
import type { ActionCell, Chart, Pillar } from '../types'

interface Item {
  chart: Chart
  pillar: Pillar
  cell: ActionCell
}

export default function Today() {
  const all = useCharts()
  const checkins = useCheckins()
  const today = toDateKey()
  const charts = useMemo(() => (all ?? []).filter((c) => !c.archived), [all])
  const loggedToday = useMemo(() => new Set(checkins.filter((c) => c.date === today).map((c) => c.cellId)), [checkins, today])
  const weekCounts = useMemo(() => weekCountsByCell(checkins), [checkins])

  if (all === undefined) return null
  if (charts.length === 0) {
    return (
      <EmptyState title="Nothing to do yet">
        Create your first goal and your daily habits and tasks will show up here.
        <div className="mt-4">
          <ButtonLink to="/new" variant="primary">Create a goal</ButtonLink>
        </div>
      </EmptyState>
    )
  }

  const items: Item[] = charts.flatMap((chart) => chart.pillars.flatMap((pillar) => pillar.actions.filter(isActive).map((cell) => ({ chart, pillar, cell }))))
  const habits = items
    .filter((i) => i.cell.kind === 'habit')
    .sort((a, b) => onTrack(a, weekCounts) - onTrack(b, weekCounts))
  const weekAhead = toDateKey(new Date(Date.now() + 7 * 86_400_000))
  const focus = items.filter(
    (i) => i.cell.kind === 'task' && i.cell.status !== 'done' && (i.cell.status === 'doing' || (i.cell.dueDate && i.cell.dueDate <= weekAhead)),
  )
  const doneToday = items.filter((i) => i.cell.kind === 'task' && i.cell.completedAt && toDateKey(new Date(i.cell.completedAt)) === today)
  const suggestions = focus.length === 0 ? charts.flatMap((chart) => items.filter((i) => i.chart.id === chart.id && i.cell.kind === 'task' && i.cell.status === 'todo').slice(0, 2)) : []
  const loggedCount = habits.filter((h) => loggedToday.has(h.cell.id)).length

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-wide text-berry">{formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Today</h1>
        <p className="text-muted">
          {habits.length > 0 && `${loggedCount} of ${habits.length} habits logged`}
          {doneToday.length > 0 && ` · ${doneToday.length} ${doneToday.length === 1 ? 'task' : 'tasks'} finished`}
        </p>
      </div>

      <VoiceCheckIn charts={charts} loggedToday={loggedToday} />

      {habits.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 font-extrabold">↻ Habits</h2>
          <ul className="space-y-2">
            {habits.map((h) => {
              const on = loggedToday.has(h.cell.id)
              const count = weekCounts.get(h.cell.id) ?? 0
              const target = h.cell.weeklyTarget ?? 3
              return (
                <Row key={h.cell.id} item={h} checked={on} onToggle={() => setCheckIn(h.chart.id, h.cell.id, !on)} multipleGoals={charts.length > 1}>
                  <span className={`whitespace-nowrap text-xs font-bold ${count >= target ? 'text-green-700' : 'text-muted'}`}>
                    {count}/{target} this week
                  </span>
                </Row>
              )
            })}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 px-1 font-extrabold">{focus.length > 0 ? '✓ Tasks to focus on' : '✓ Pick a task to start'}</h2>
        {focus.length === 0 && suggestions.length === 0 ? (
          <p className="px-1 text-sm text-muted">No open tasks. Add due dates to tasks on your chart to see them here.</p>
        ) : (
          <ul className="space-y-2">
            {[...focus, ...suggestions].map((t) => (
              <Row key={t.cell.id} item={t} checked={false} onToggle={() => updateCell(t.chart.id, t.cell.id, { status: 'done' })} multipleGoals={charts.length > 1}>
                {t.cell.status === 'doing' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">doing</span>}
                {t.cell.dueDate && (
                  <span className={`whitespace-nowrap text-xs font-bold ${t.cell.dueDate < today ? 'text-red-700' : 'text-muted'}`}>
                    {t.cell.dueDate < today ? 'overdue' : formatDate(t.cell.dueDate, { month: 'short', day: 'numeric' })}
                  </span>
                )}
              </Row>
            ))}
          </ul>
        )}
      </section>

      {doneToday.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 font-extrabold">🎉 Finished today</h2>
          <ul className="space-y-2">
            {doneToday.map((t) => (
              <Row key={t.cell.id} item={t} checked onToggle={() => updateCell(t.chart.id, t.cell.id, { status: 'todo' })} multipleGoals={charts.length > 1} />
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-sm text-muted">
        Want the full picture? <Link to="/" className="font-bold text-berry">See all goals</Link>
      </p>
    </div>
  )
}

function onTrack(i: Item, weekCounts: Map<string, number>) {
  return (weekCounts.get(i.cell.id) ?? 0) >= (i.cell.weeklyTarget ?? 3) ? 1 : 0
}

function Row({
  item,
  checked,
  onToggle,
  multipleGoals,
  children,
}: {
  item: Item
  checked: boolean
  onToggle: () => void
  multipleGoals: boolean
  children?: React.ReactNode
}) {
  const c = COLOR_CLASSES[item.pillar.color]
  return (
    <li>
      <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border bg-white p-3 transition ${checked ? 'border-transparent bg-white/60' : 'border-line hover:shadow-sm'}`}>
        <span className={`w-1.5 shrink-0 self-stretch rounded-full ${c.bar}`} />
        <input type="checkbox" className="h-6 w-6 shrink-0 accent-[#9b2d4a]" checked={checked} onChange={onToggle} />
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold ${checked ? 'text-muted line-through' : ''}`}>{item.cell.text}</span>
          <span className="block truncate text-xs text-muted">
            {item.pillar.title}
            {multipleGoals ? ` · ${item.chart.title}` : ''}
          </span>
        </span>
        {children}
      </label>
    </li>
  )
}
