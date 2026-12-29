import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Field, inputClass } from '../../components/ui'
import { useReviews } from '../../hooks'
import { cellScore, isActive, weekCountsByCell } from '../../lib/chart'
import { formatDate, startOfWeek, toDateKey, weekDateKeys } from '../../lib/dates'
import { createSnapshot, saveReview } from '../../lib/store'
import type { Chart, CheckIn, Review } from '../../types'

export function ReviewTab({ chart, checkins }: { chart: Chart; checkins: CheckIn[] }) {
  const reviews = useReviews(chart.id)
  const weekOf = toDateKey(startOfWeek())
  const existing = reviews.find((r) => r.weekOf === weekOf)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <WeekSummary chart={chart} checkins={checkins} />
        <ReviewForm key={existing?.id ?? 'new'} chart={chart} weekOf={weekOf} existing={existing} />
      </div>
      <aside className="space-y-3">
        <div className="rounded-3xl bg-berry p-5 text-white">
          <h3 className="font-extrabold">Your "why"</h3>
          <p className="mt-2 text-sm opacity-95">{chart.reflection.why || 'Add your reason on the "Why & how" tab.'}</p>
        </div>
        <h3 className="px-1 pt-2 font-extrabold">Past reviews</h3>
        {reviews.filter((r) => r.weekOf !== weekOf).length === 0 && <p className="px-1 text-sm text-muted">Your past weekly reviews will appear here.</p>}
        {reviews
          .filter((r) => r.weekOf !== weekOf)
          .map((r) => (
            <PastReview key={r.id} review={r} />
          ))}
      </aside>
    </div>
  )
}

function WeekSummary({ chart, checkins }: { chart: Chart; checkins: CheckIn[] }) {
  const week = new Set(weekDateKeys())
  const counts = weekCountsByCell(checkins)
  const cells = chart.pillars.flatMap((p) => p.actions.filter(isActive))
  const completed = cells.filter((a) => a.kind === 'task' && a.completedAt && week.has(toDateKey(new Date(a.completedAt))))
  const habits = cells.filter((a) => a.kind === 'habit')
  const onTrack = habits.filter((a) => cellScore(a, counts) >= 1)

  return (
    <div className="mb-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h2 className="text-lg font-extrabold">Week of {formatDate(weekDateKeys()[0], { month: 'long', day: 'numeric' })}</h2>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <Stat value={completed.length} label="tasks finished" />
        <Stat value={`${onTrack.length}/${habits.length}`} label="habits on track" />
        <Stat value={checkins.filter((c) => week.has(c.date)).length} label="habit check-ins" />
      </div>
      {completed.length > 0 && (
        <p className="mt-4 text-sm">
          <b>Finished:</b> {completed.map((a) => a.text).join(' · ')}
        </p>
      )}
      <p className="mt-3 text-sm text-muted">
        Need to tick something off first? Go to the <Link to={`/goal/${chart.id}`} className="font-bold text-berry">chart</Link>.
      </p>
    </div>
  )
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-2xl bg-paper p-3">
      <div className="text-2xl font-extrabold text-berry">{value}</div>
      <div className="text-xs font-bold text-muted">{label}</div>
    </div>
  )
}

function ReviewForm({ chart, weekOf, existing }: { chart: Chart; weekOf: string; existing?: Review }) {
  const [wins, setWins] = useState(existing?.wins ?? '')
  const [stuck, setStuck] = useState(existing?.stuck ?? '')
  const [changes, setChanges] = useState(existing?.changes ?? '')
  const [snapshot, setSnapshot] = useState(true)
  const [saved, setSaved] = useState(false)

  const submit = async () => {
    await saveReview({ id: existing?.id, chartId: chart.id, weekOf, wins, stuck, changes })
    if (snapshot && !existing) await createSnapshot(chart, `Weekly review · ${formatDate(weekOf, { month: 'short', day: 'numeric' })}`)
    setSaved(true)
  }

  return (
    <div className="space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-extrabold">5-minute review</h2>
        <p className="text-sm text-muted">Best done on Sunday. Be honest and kind to yourself.</p>
      </div>
      <Field label="What went well this week?" hint="Small wins count.">
        <textarea className={inputClass} rows={3} value={wins} onChange={(e) => setWins(e.target.value)} />
      </Field>
      <Field label="What got in the way?" hint="Which actions did you avoid, and why?">
        <textarea className={inputClass} rows={3} value={stuck} onChange={(e) => setStuck(e.target.value)} />
      </Field>
      <Field label="What will I change next week?" hint="Make an action smaller, swap one out, or move a time slot.">
        <textarea className={inputClass} rows={3} value={changes} onChange={(e) => setChanges(e.target.value)} />
      </Field>
      {!existing && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={snapshot} onChange={(e) => setSnapshot(e.target.checked)} />
          Save a snapshot of my chart in History
        </label>
      )}
      <div className="flex items-center justify-end gap-3">
        {saved && <span className="text-sm font-bold text-green-700">Saved ✓</span>}
        <Button variant="primary" onClick={submit} disabled={!wins && !stuck && !changes}>
          {existing ? 'Update review' : 'Save review'}
        </Button>
      </div>
    </div>
  )
}

function PastReview({ review }: { review: Review }) {
  return (
    <details className="rounded-2xl border border-line bg-white p-4 text-sm">
      <summary className="cursor-pointer font-bold">Week of {formatDate(review.weekOf)}</summary>
      <div className="mt-2 space-y-2">
        {review.wins && <p><b>Went well:</b> {review.wins}</p>}
        {review.stuck && <p><b>Got in the way:</b> {review.stuck}</p>}
        {review.changes && <p><b>Changing:</b> {review.changes}</p>}
      </div>
    </details>
  )
}
