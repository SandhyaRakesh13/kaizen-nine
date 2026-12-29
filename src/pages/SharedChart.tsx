import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MandalaGrid } from '../components/MandalaGrid'
import { REFLECTION_QUESTIONS } from '../components/ReflectionFields'
import { ButtonLink, EmptyState, ProgressRing } from '../components/ui'
import { chartProgress } from '../lib/chart'
import { formatDate } from '../lib/dates'
import { fetchSharedChart } from '../lib/sync'

type Shared = Awaited<ReturnType<typeof fetchSharedChart>>

export default function SharedChart() {
  const { shareId } = useParams()
  const [state, setState] = useState<{ loading: boolean; data: Shared }>({ loading: true, data: null })

  useEffect(() => {
    if (shareId) fetchSharedChart(shareId).then((data) => setState({ loading: false, data }))
  }, [shareId])

  if (state.loading) return <p className="text-center text-muted">Loading…</p>
  if (!state.data) {
    return (
      <EmptyState title="This link isn't available">
        The owner may have stopped sharing it. <Link to="/" className="font-bold text-berry">Make your own chart</Link>
      </EmptyState>
    )
  }

  const { chart, weekCounts } = state.data.data
  const counts = new Map(Object.entries(weekCounts))
  const progress = chartProgress(chart, counts)

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <ProgressRing percent={progress.percent} size={64} />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-berry">Shared goal · read only</p>
            <h1 className="text-xl sm:text-2xl font-extrabold">{chart.title}</h1>
            <p className="text-sm text-muted">
              {chart.targetDate ? `By ${formatDate(chart.targetDate)} · ` : ''}Updated {formatDate(state.data.updated_at)}
            </p>
          </div>
        </div>
        <ButtonLink to="/new" variant="primary">Make my own chart</ButtonLink>
      </div>
      <div className="mx-auto max-w-[960px]">
        <MandalaGrid chart={chart} mode="view" weekCounts={counts} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {REFLECTION_QUESTIONS.map((q) =>
          chart.reflection[q.key] ? (
            <div key={q.key} className="rounded-3xl border border-line bg-white p-5">
              <p className="font-extrabold text-berry">{q.label}</p>
              <p className="mt-1 text-sm">{chart.reflection[q.key]}</p>
            </div>
          ) : null,
        )}
      </div>
    </div>
  )
}
