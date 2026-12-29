import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MandalaGrid, type PrintStyle } from '../components/MandalaGrid'
import { REFLECTION_QUESTIONS } from '../components/ReflectionFields'
import { Button } from '../components/ui'
import { useChart, useCheckins } from '../hooks'
import { weekCountsByCell } from '../lib/chart'
import { formatDate } from '../lib/dates'

const PAPERS = {
  letter: { label: 'US Letter (8.5 × 11 in)', w: 215.9, h: 279.4, css: 'letter' },
  a4: { label: 'A4 (210 × 297 mm)', w: 210, h: 297, css: 'A4' },
  tabloid: { label: 'Tabloid poster (11 × 17 in)', w: 279.4, h: 431.8, css: '11in 17in' },
  a3: { label: 'A3 poster (297 × 420 mm)', w: 297, h: 420, css: 'A3' },
} as const
type PaperKey = keyof typeof PAPERS

const MARGIN = 10
const MM_TO_PX = 3.7795

function defaultPaper(): PaperKey {
  const saved = localStorage.getItem('print-paper') as PaperKey | null
  if (saved && saved in PAPERS) return saved
  return /^en-(US|CA)|es-MX/.test(navigator.language) ? 'letter' : 'a4'
}

export default function PrintPage() {
  const { id } = useParams()
  const chart = useChart(id)
  const checkins = useCheckins(id)
  const weekCounts = useMemo(() => weekCountsByCell(checkins), [checkins])
  const [paper, setPaper] = useState<PaperKey>(defaultPaper)
  const [style, setStyle] = useState<PrintStyle>('clean')
  const [showProgress, setShowProgress] = useState(false)
  const [showReflection, setShowReflection] = useState(true)
  const [viewport, setViewport] = useState(window.innerWidth)

  useEffect(() => {
    localStorage.setItem('print-paper', paper)
  }, [paper])
  useEffect(() => {
    const fn = () => setViewport(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])

  if (chart === undefined) return null
  if (chart === null) return <p className="p-8">Goal not found. <Link to="/" className="text-berry font-bold">Back</Link></p>

  const size = PAPERS[paper]
  const contentW = size.w - MARGIN * 2
  const gridW = Math.min(contentW, size.h - MARGIN * 2 - (showReflection ? 62 : 22))
  const fontPt = 7.4 * (gridW / 190)
  const zoom = Math.min(1, (viewport - 32) / (size.w * MM_TO_PX))

  return (
    <div className="min-h-screen bg-[#efe9df] print:bg-white">
      <style>{`@page { size: ${size.css} portrait; margin: ${MARGIN}mm; } @media print { .print-page { zoom: 1 !important; box-shadow: none !important; } }`}</style>

      <div className="no-print sticky top-0 z-10 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to={`/goal/${chart.id}`} className="font-bold text-muted hover:text-berry">← Back</Link>
          <select className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold" value={paper} onChange={(e) => setPaper(e.target.value as PaperKey)} aria-label="Paper size">
            {Object.entries(PAPERS).map(([k, p]) => (
              <option key={k} value={k}>{p.label}</option>
            ))}
          </select>
          <select className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold" value={style} onChange={(e) => setStyle(e.target.value as PrintStyle)} aria-label="Style">
            <option value="clean">Clean wall chart</option>
            <option value="tracking">With tick boxes (track by hand)</option>
          </select>
          <label className="flex items-center gap-1.5 text-sm font-semibold">
            <input type="checkbox" checked={showProgress} onChange={(e) => setShowProgress(e.target.checked)} /> Show what's done
          </label>
          <label className="flex items-center gap-1.5 text-sm font-semibold">
            <input type="checkbox" checked={showReflection} onChange={(e) => setShowReflection(e.target.checked)} /> Include my "why"
          </label>
          <Button variant="primary" className="ml-auto" onClick={() => window.print()}>🖨 Print / Save as PDF</Button>
        </div>
        <p className="mx-auto max-w-5xl px-4 pb-2 text-xs text-muted">
          Tip: in the print window, pick the same paper size, turn on "Background graphics", and set margins to "Default".
        </p>
      </div>

      <div className="flex justify-center p-4 sm:p-8 print:p-0">
        <div
          className="print-page bg-white shadow-xl print:shadow-none"
          style={{ width: `${contentW}mm`, minHeight: `${size.h - MARGIN * 2}mm`, padding: 0, zoom, boxSizing: 'content-box', outline: `${MARGIN}mm solid white` }}
        >
          <div className="mx-auto flex flex-col items-center" style={{ width: `${gridW}mm` }}>
            <div className="mb-[4mm] flex w-full items-end justify-between gap-[4mm]">
              <h1 className="font-extrabold leading-tight" style={{ fontSize: `${fontPt * 2}pt` }}>{chart.title}</h1>
              {chart.targetDate && (
                <span className="whitespace-nowrap font-bold text-muted" style={{ fontSize: `${fontPt * 1.2}pt` }}>by {formatDate(chart.targetDate)}</span>
              )}
            </div>
            <div className="w-full">
              <MandalaGrid chart={chart} mode="view" weekCounts={weekCounts} print={{ style, showProgress, fontPt }} />
            </div>
            {showReflection && (
              <div className="mt-[5mm] grid w-full grid-cols-3 gap-[3mm]" style={{ fontSize: `${fontPt}pt` }}>
                {REFLECTION_QUESTIONS.map((q) => (
                  <div key={q.key} className="rounded-[2mm] border-2 border-line p-[2.5mm]">
                    <p className="font-extrabold text-berry">{q.label}</p>
                    <p className="mt-[1mm] leading-snug">{chart.reflection[q.key] || ' '}</p>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-[3mm] w-full text-right text-muted" style={{ fontSize: `${fontPt * 0.75}pt` }}>Made with Kaizen Nine</p>
          </div>
        </div>
      </div>
    </div>
  )
}
