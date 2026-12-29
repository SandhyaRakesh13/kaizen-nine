import { ProgressBar } from '../../components/ui'
import { cellScore, isActive, pillarProgress } from '../../lib/chart'
import { COLOR_CLASSES } from '../../lib/colors'
import { formatDate, toDateKey } from '../../lib/dates'
import { updateCell } from '../../lib/store'
import type { ActionCell, Chart, Pillar } from '../../types'

export function ProgressTab({ chart, weekCounts }: { chart: Chart; weekCounts: Map<string, number> }) {
  const today = toDateKey()
  const withPillar = chart.pillars.flatMap((p) => p.actions.filter(isActive).map((a) => ({ a, p })))
  const overdue = withPillar.filter(({ a }) => a.kind === 'task' && a.status !== 'done' && a.dueDate && a.dueDate < today)
  const upcoming = withPillar
    .filter(({ a }) => a.kind === 'task' && a.status !== 'done' && a.dueDate && a.dueDate >= today)
    .sort((x, y) => x.a.dueDate!.localeCompare(y.a.dueDate!))
    .slice(0, 6)
  const doing = withPillar.filter(({ a }) => a.kind === 'task' && a.status === 'doing')
  const behindHabits = withPillar.filter(({ a }) => a.kind === 'habit' && cellScore(a, weekCounts) < 1)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {chart.pillars.map((p) => (
          <PillarCard key={p.id} pillar={p} chartId={chart.id} weekCounts={weekCounts} />
        ))}
      </div>
      <aside className="space-y-4">
        <ListCard title="⚠ Overdue" empty="Nothing overdue. Nice!" items={overdue.map(({ a, p }) => ({ a, p, meta: `was due ${formatDate(a.dueDate)}` }))} />
        <ListCard title="📅 Coming up" empty="Add due dates to actions to see them here." items={upcoming.map(({ a, p }) => ({ a, p, meta: formatDate(a.dueDate) }))} />
        <ListCard title="⏳ In progress" empty="Nothing in progress right now." items={doing.map(({ a, p }) => ({ a, p }))} />
        <ListCard
          title="↻ Habits to do this week"
          empty="All habits on track this week 🎉"
          items={behindHabits.map(({ a, p }) => ({ a, p, meta: `${weekCounts.get(a.id) ?? 0}/${a.weeklyTarget ?? 3}` }))}
        />
      </aside>
    </div>
  )
}

function PillarCard({ pillar, chartId, weekCounts }: { pillar: Pillar; chartId: string; weekCounts: Map<string, number> }) {
  const prog = pillarProgress(pillar, weekCounts)
  const c = COLOR_CLASSES[pillar.color]
  const actions = pillar.actions.filter((a) => a.text.trim())
  return (
    <details className="group rounded-3xl border border-line bg-white p-5" open={prog.percent < 100 && actions.length > 0}>
      <summary className="flex cursor-pointer list-none items-center gap-4">
        <span className={`h-10 w-10 shrink-0 rounded-xl ${c.fill} border-2 ${c.border}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-extrabold truncate">{pillar.title || 'Untitled area'}</h3>
            <span className="text-sm font-bold">{prog.percent}%</span>
          </div>
          <ProgressBar percent={prog.percent} colorClass={c.bar} />
          <p className="mt-1 text-xs text-muted">
            {prog.done} done · {prog.doing} in progress · {prog.todo} to do{prog.habits ? ` · ${prog.habitsOnTrack}/${prog.habits} habits on track` : ''}
          </p>
        </div>
      </summary>
      {actions.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {actions.map((a) => (
            <ActionRow key={a.id} a={a} chartId={chartId} weekCount={weekCounts.get(a.id) ?? 0} />
          ))}
        </ul>
      )}
    </details>
  )
}

function ActionRow({ a, chartId, weekCount }: { a: ActionCell; chartId: string; weekCount: number }) {
  if (a.kind === 'habit') {
    const target = a.weeklyTarget ?? 3
    return (
      <li className={`flex items-center justify-between gap-3 py-2 ${a.status === 'paused' ? 'opacity-50' : ''}`}>
        <span className="text-sm">↻ {a.text}</span>
        <span className={`text-xs font-bold ${weekCount >= target ? 'text-green-700' : 'text-muted'}`}>
          {weekCount}/{target} this week
        </span>
      </li>
    )
  }
  const done = a.status === 'done'
  return (
    <li className={`flex items-center gap-3 py-2 ${a.status === 'paused' ? 'opacity-50' : ''}`}>
      <input
        type="checkbox"
        className="h-4 w-4 accent-[#9b2d4a]"
        checked={done}
        onChange={() => updateCell(chartId, a.id, { status: done ? 'todo' : 'done' })}
        aria-label={`Mark "${a.text}" ${done ? 'not done' : 'done'}`}
      />
      <span className={`flex-1 text-sm ${done ? 'line-through text-muted' : ''}`}>{a.text}</span>
      {a.status === 'doing' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">doing</span>}
      {a.dueDate && !done && <span className="text-[11px] text-muted">{formatDate(a.dueDate, { month: 'short', day: 'numeric' })}</span>}
    </li>
  )
}

function ListCard({ title, empty, items }: { title: string; empty: string; items: { a: ActionCell; p: Pillar; meta?: string }[] }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5">
      <h3 className="font-extrabold">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map(({ a, p, meta }) => (
            <li key={a.id} className="flex items-start gap-2 text-sm">
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${COLOR_CLASSES[p.color].bar}`} />
              <span className="flex-1">{a.text}</span>
              {meta && <span className="text-xs text-muted whitespace-nowrap">{meta}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
