import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ButtonLink, ProgressRing } from '../components/ui'
import { useCharts, useCheckins, useReviews } from '../hooks'
import { chartProgress, pillarProgress, weekCountsByCell } from '../lib/chart'
import { COLOR_CLASSES } from '../lib/colors'
import { formatDate, startOfWeek, toDateKey } from '../lib/dates'
import type { Chart, CheckIn, Review } from '../types'

export default function Dashboard() {
  const charts = useCharts()
  const checkins = useCheckins()
  const reviews = useReviews()
  const [showArchived, setShowArchived] = useState(false)

  if (charts === undefined) return null
  if (charts.length === 0) return <Welcome />

  const visible = charts.filter((c) => !!c.archived === showArchived)
  const archivedCount = charts.filter((c) => c.archived).length

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{showArchived ? 'Archived goals' : 'My goals'}</h1>
          <p className="text-muted">Small steps, every week.</p>
        </div>
        <ButtonLink to="/new" variant="primary">+ New goal</ButtonLink>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((chart) => (
          <GoalCard key={chart.id} chart={chart} checkins={checkins} reviews={reviews} />
        ))}
      </div>
      {visible.length === 0 && <p className="text-muted">Nothing here yet.</p>}

      {(archivedCount > 0 || showArchived) && (
        <button className="mt-6 text-sm font-bold text-muted hover:text-berry cursor-pointer" onClick={() => setShowArchived(!showArchived)}>
          {showArchived ? '← Back to active goals' : `Show archived goals (${archivedCount})`}
        </button>
      )}
    </div>
  )
}

function GoalCard({ chart, checkins, reviews }: { chart: Chart; checkins: CheckIn[]; reviews: Review[] }) {
  const mine = checkins.filter((c) => c.chartId === chart.id)
  const counts = weekCountsByCell(mine)
  const progress = chartProgress(chart, counts)
  const thisWeek = toDateKey(startOfWeek())
  const reviewedThisWeek = reviews.some((r) => r.chartId === chart.id && r.weekOf === thisWeek)
  const isSunday = new Date().getDay() === 0

  return (
    <Link
      to={`/goal/${chart.id}`}
      className="group block rounded-3xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-extrabold leading-snug group-hover:text-berry">{chart.title || 'Untitled goal'}</h2>
          {chart.targetDate && <p className="text-sm text-muted">By {formatDate(chart.targetDate)}</p>}
        </div>
        <ProgressRing percent={progress.percent} />
      </div>

      <div className="mt-4 grid grid-cols-8 gap-1" aria-label="Progress by area">
        {chart.pillars.map((p) => {
          const pct = pillarProgress(p, counts).percent
          return (
            <div key={p.id} title={`${p.title}: ${pct}%`} className="h-10 overflow-hidden rounded-md bg-[#f4eee5] flex flex-col justify-end">
              <div className={`${COLOR_CLASSES[p.color].bar}`} style={{ height: `${Math.max(pct, 4)}%` }} />
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-paper px-2.5 py-1">✓ {progress.done} {progress.done === 1 ? 'task' : 'tasks'} done</span>
        {progress.habits > 0 && (
          <span className="rounded-full bg-paper px-2.5 py-1">
            ↻ {progress.habitsOnTrack}/{progress.habits} habits on track
          </span>
        )}
        {!reviewedThisWeek && (
          <span className={`rounded-full px-2.5 py-1 ${isSunday ? 'bg-berry text-white' : 'bg-k-yellow'}`}>Weekly review due</span>
        )}
      </div>
    </Link>
  )
}

function Welcome() {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <div className="mx-auto mb-6 grid w-40 grid-cols-3 gap-1.5">
        {['bg-k-pink', 'bg-k-yellow', 'bg-k-blue', 'bg-k-lavender', 'bg-berry', 'bg-k-peach', 'bg-k-green', 'bg-k-rose', 'bg-k-teal'].map((c, i) => (
          <div key={i} className={`aspect-square rounded-xl ${c}`} />
        ))}
      </div>
      <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
        One big goal. <span className="text-berry">Eight areas.</span> Sixty-four small steps.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
        Kaizen Nine uses the Japanese Mandala Chart, the method Shohei Ohtani used at 16, to turn a big dream into actions you can do this week. Print it for your
        wall, then tick things off as you go.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/new" variant="primary" className="px-6 py-3 text-lg">Create my first goal</ButtonLink>
        <ButtonLink to="/how-it-works" className="px-6 py-3 text-lg">How it works</ButtonLink>
      </div>
      <div className="mt-12 grid gap-4 text-left sm:grid-cols-3">
        {[
          ['1. Plan', 'Write your goal in the centre, choose 8 areas that support it, and 8 small actions for each.'],
          ['2. Print', 'Put it on your wall so you see it every day. Choose A4, Letter or poster size.'],
          ['3. Track', 'Tick off tasks, log habits each week, and do a 5-minute review every Sunday.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-3xl border border-line bg-white p-5">
            <h3 className="font-extrabold">{t}</h3>
            <p className="mt-1 text-sm text-muted">{d}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 text-xs text-muted">Your goals are saved on this device. No account needed.</p>
    </div>
  )
}
