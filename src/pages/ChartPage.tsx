import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CellSheet, PillarSheet } from '../components/CellSheet'
import { MandalaGrid, type GridMode } from '../components/MandalaGrid'
import { ShareModal } from '../components/ShareModal'
import { Button, ButtonLink, EmptyState, ProgressRing } from '../components/ui'
import { useChart, useCheckins } from '../hooks'
import { chartProgress, cloneChart, filledCount, weekCountsByCell } from '../lib/chart'
import { formatDate } from '../lib/dates'
import { autoSnapshotIfDue, deleteChart, saveChart, setChartText } from '../lib/store'
import type { Chart } from '../types'
import { AboutTab } from './tabs/AboutTab'
import { HistoryTab } from './tabs/HistoryTab'
import { ProgressTab } from './tabs/ProgressTab'
import { ReviewTab } from './tabs/ReviewTab'

export default function ChartPage() {
  const { id } = useParams()
  const chart = useChart(id)
  const checkins = useCheckins(id)
  const weekCounts = useMemo(() => weekCountsByCell(checkins), [checkins])

  useEffect(() => {
    if (chart) void autoSnapshotIfDue(chart)
    // Only once per goal opened, not on every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart?.id])

  if (chart === undefined) return null
  if (chart === null) {
    return (
      <EmptyState title="Goal not found">
        It may have been deleted. <Link to="/" className="font-bold text-berry">Back to my goals</Link>
      </EmptyState>
    )
  }

  const progress = chartProgress(chart, weekCounts)
  const tabs = [
    ['', 'Chart'],
    ['about', 'Why & how'],
    ['progress', 'Progress'],
    ['review', 'Weekly review'],
    ['history', 'History'],
  ]

  return (
    <div>
      <Header chart={chart} percent={progress.percent} />
      <nav className="no-print mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-white/70 p-1 border border-line">
        {tabs.map(([path, label]) => (
          <NavLink
            key={path}
            to={path ? `/goal/${chart.id}/${path}` : `/goal/${chart.id}`}
            end
            className={({ isActive }) =>
              `whitespace-nowrap rounded-xl px-3 sm:px-4 py-2 text-sm font-bold transition ${isActive ? 'bg-berry text-white shadow-sm' : 'text-muted hover:text-ink'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<ChartTab chart={chart} weekCounts={weekCounts} />} />
        <Route path="about" element={<AboutTab chart={chart} />} />
        <Route path="progress" element={<ProgressTab chart={chart} weekCounts={weekCounts} />} />
        <Route path="review" element={<ReviewTab chart={chart} checkins={checkins} />} />
        <Route path="history" element={<HistoryTab chart={chart} />} />
      </Routes>
    </div>
  )
}

function Header({ chart, percent }: { chart: Chart; percent: number }) {
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const [share, setShare] = useState(false)

  const duplicate = async () => {
    const copy = cloneChart(chart)
    await saveChart(copy)
    navigate(`/goal/${copy.id}`)
  }
  const remove = async () => {
    if (!confirm(`Delete "${chart.title || 'this goal'}"? This can't be undone.`)) return
    await deleteChart(chart.id)
    navigate('/')
  }

  return (
    <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <ProgressRing percent={percent} size={64} />
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">{chart.title || 'Untitled goal'}</h1>
          <p className="text-sm text-muted">
            {chart.targetDate ? `By ${formatDate(chart.targetDate)} · ` : ''}
            {filledCount(chart)} of 73 boxes filled
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ButtonLink to={`/goal/${chart.id}/print`}>🖨 Print</ButtonLink>
        <Button onClick={() => setShare(true)}>↗ Share</Button>
        <div className="relative">
          <Button variant="ghost" onClick={() => setMenu(!menu)} aria-label="More options">•••</Button>
          {menu && (
            <div className="absolute right-0 z-20 mt-1 w-48 rounded-2xl border border-line bg-white p-1 shadow-lg" onMouseLeave={() => setMenu(false)}>
              <MenuItem onClick={duplicate}>Duplicate goal</MenuItem>
              <MenuItem onClick={() => saveChart({ ...chart, archived: !chart.archived }).then(() => setMenu(false))}>
                {chart.archived ? 'Unarchive' : 'Archive (achieved or on hold)'}
              </MenuItem>
              <MenuItem onClick={remove} danger>Delete goal</MenuItem>
            </div>
          )}
        </div>
      </div>
      {share && <ShareModal chart={chart} onClose={() => setShare(false)} />}
    </div>
  )
}

function MenuItem({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-paper cursor-pointer ${danger ? 'text-red-700' : ''}`}>
      {children}
    </button>
  )
}

function ChartTab({ chart, weekCounts }: { chart: Chart; weekCounts: Map<string, number> }) {
  const [params, setParams] = useSearchParams()
  const mode: GridMode = params.get('mode') === 'fill' ? 'fill' : 'track'
  const setMode = (m: GridMode) => setParams(m === 'fill' ? { mode: 'fill' } : {}, { replace: true })
  const [openCell, setOpenCell] = useState<{ p: number; a: number } | null>(null)
  const [openPillar, setOpenPillar] = useState<number | null>(null)

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-line bg-white p-1" role="tablist">
          {(
            [
              ['fill', '✎ Fill in'],
              ['track', '✓ Track'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-xl px-4 py-1.5 text-sm font-bold cursor-pointer ${mode === m ? 'bg-ink text-white' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">
          {mode === 'fill'
            ? 'Click any box and type. Tab moves to the next box. Everything saves automatically.'
            : 'Click an action to mark it done or log a habit. Click an area for its details.'}
        </p>
      </div>

      <div className="mx-auto max-w-[960px]">
        <MandalaGrid
          chart={chart}
          mode={mode}
          weekCounts={weekCounts}
          onText={(target, text) => setChartText(chart.id, target, text)}
          onActionClick={(p, a) => setOpenCell({ p, a })}
          onPillarClick={(p) => setOpenPillar(p)}
        />
      </div>

      {mode === 'track' && (
        <div className="no-print mt-5 flex flex-wrap justify-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-berry text-[10px] text-white">✓</span> Done</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> In progress</span>
          <span className="flex items-center gap-1.5"><span className="flex gap-[2px]"><span className="h-1.5 w-1.5 rounded-full bg-berry" /><span className="h-1.5 w-1.5 rounded-full bg-ink/15" /></span> Habit check-ins this week</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-k-green" /> Filled box = done / habit on track</span>
        </div>
      )}

      {openCell && <CellSheet chart={chart} p={openCell.p} a={openCell.a} onClose={() => setOpenCell(null)} />}
      {openPillar !== null && <PillarSheet chart={chart} p={openPillar} onClose={() => setOpenPillar(null)} />}
    </div>
  )
}
