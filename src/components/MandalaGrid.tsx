import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { cellScore, pillarProgress, RING_POSITIONS } from '../lib/chart'
import { COLOR_CLASSES } from '../lib/colors'
import type { TextTarget } from '../lib/store'
import type { ActionCell, Chart, Pillar } from '../types'
import { EditableText } from './EditableText'

export type GridMode = 'fill' | 'track' | 'view'
export type PrintStyle = 'clean' | 'tracking'

interface GridProps {
  chart: Chart
  mode: GridMode
  weekCounts: Map<string, number>
  onText?: (target: TextTarget, text: string) => void
  onActionClick?: (p: number, a: number) => void
  onPillarClick?: (p: number) => void
  /** Set when rendering for paper instead of the screen. */
  print?: { style: PrintStyle; showProgress: boolean; fontPt: number }
}

export function useIsWide(query = '(min-width: 768px)') {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const fn = () => setWide(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [query])
  return wide
}

/** Full 9×9 chart on wide screens; a tap-to-zoom 3×3 view on phones. */
export function MandalaGrid(props: GridProps) {
  const wide = useIsWide()
  if (props.print || wide) return <FullGrid {...props} />
  return <ZoomGrid {...props} />
}

function FullGrid(props: GridProps) {
  const { chart, print } = props
  const style: CSSProperties = { fontSize: print ? `${print.fontPt}pt` : 'clamp(9px, 1.15vw, 13px)' }
  return (
    <div className={`grid grid-cols-3 ${print ? 'gap-[2.2mm]' : 'gap-2 sm:gap-3'}`} style={style}>
      {Array.from({ length: 9 }, (_, block) => {
        if (block === 4) return <CenterBlock key={block} {...props} />
        const p = RING_POSITIONS.indexOf(block as (typeof RING_POSITIONS)[number])
        return <PillarBlock key={block} {...props} pillar={chart.pillars[p]} p={p} />
      })}
    </div>
  )
}

function BlockGrid({ children, print }: { children: ReactNode; print?: boolean }) {
  return <div className={`grid grid-cols-3 ${print ? 'gap-[1mm]' : 'gap-1 sm:gap-1.5'}`}>{children}</div>
}

function CenterBlock({ chart, mode, onText, onPillarClick, print, weekCounts }: GridProps) {
  return (
    <BlockGrid print={!!print}>
      {Array.from({ length: 9 }, (_, pos) => {
        if (pos === 4) {
          return (
            <GoalCell key={pos} print={!!print}>
              {mode === 'fill' ? (
                <EditableText value={chart.title} placeholder="your big goal" onCommit={(t) => onText?.({ type: 'title' }, t)} />
              ) : (
                <span className="mandala-cell-text">{chart.title || 'your big goal'}</span>
              )}
            </GoalCell>
          )
        }
        const p = RING_POSITIONS.indexOf(pos as (typeof RING_POSITIONS)[number])
        const pillar = chart.pillars[p]
        return (
          <PillarCell
            key={pos}
            pillar={pillar}
            percent={print?.showProgress || mode === 'track' ? pillarProgress(pillar, weekCounts).percent : undefined}
            print={!!print}
            editable={mode === 'fill'}
            onCommit={(t) => onText?.({ type: 'pillar', p }, t)}
            onClick={mode !== 'fill' && onPillarClick ? () => onPillarClick(p) : undefined}
          />
        )
      })}
    </BlockGrid>
  )
}

function PillarBlock({ pillar, p, mode, onText, onActionClick, onPillarClick, print, weekCounts }: GridProps & { pillar: Pillar; p: number }) {
  return (
    <BlockGrid print={!!print}>
      {Array.from({ length: 9 }, (_, pos) => {
        if (pos === 4) {
          return (
            <PillarCell
              key={pos}
              pillar={pillar}
              print={!!print}
              editable={mode === 'fill'}
              onCommit={(t) => onText?.({ type: 'pillar', p }, t)}
              onClick={mode !== 'fill' && onPillarClick ? () => onPillarClick(p) : undefined}
            />
          )
        }
        const a = RING_POSITIONS.indexOf(pos as (typeof RING_POSITIONS)[number])
        return (
          <ActionCellView
            key={pos}
            cell={pillar.actions[a]}
            pillar={pillar}
            mode={mode}
            print={print}
            weekCount={weekCounts.get(pillar.actions[a].id) ?? 0}
            onCommit={(t) => onText?.({ type: 'action', p, a }, t)}
            onClick={onActionClick ? () => onActionClick(p, a) : undefined}
          />
        )
      })}
    </BlockGrid>
  )
}

const cellBase =
  'relative aspect-square flex items-center justify-center text-center leading-tight rounded-lg sm:rounded-xl border-2 p-1 overflow-hidden'

/** Shrinks titles whose longest word would otherwise be split across lines. */
function titleFontSize(text: string, base = 1.3, fitsChars = 8) {
  const longest = Math.max(0, ...text.split(/\s+/).map((w) => w.length))
  return `${base * Math.max(0.6, Math.min(1, fitsChars / longest))}em`
}

function GoalCell({ children, print }: { children: ReactNode; print: boolean }) {
  return (
    <div className={`${cellBase} ${print ? 'rounded-[1.6mm]' : ''} bg-berry border-berry text-white font-extrabold shadow-sm`}>
      {children}
    </div>
  )
}

function PillarCell({
  pillar,
  percent,
  print,
  editable,
  onCommit,
  onClick,
}: {
  pillar: Pillar
  percent?: number
  print: boolean
  editable: boolean
  onCommit: (t: string) => void
  onClick?: () => void
}) {
  const c = COLOR_CLASSES[pillar.color]
  const body = editable ? (
    <EditableText value={pillar.title} placeholder="area" onCommit={onCommit} className="font-extrabold" />
  ) : (
    <span className="mandala-cell-text font-extrabold">{pillar.title || 'area'}</span>
  )
  const classes = `${cellBase} ${print ? 'rounded-[1.6mm]' : ''} ${c.fill} ${c.border}`
  const inner = (
    <>
      <span className="w-full" style={{ fontSize: titleFontSize(pillar.title || 'area') }}>{body}</span>
      {percent !== undefined && (
        <span className="absolute bottom-0.5 left-0 right-0 text-[0.75em] font-bold opacity-70">{percent}%</span>
      )}
    </>
  )
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${classes} cursor-pointer hover:brightness-[0.97] transition`}>
        {inner}
      </button>
    )
  }
  return <div className={classes}>{inner}</div>
}

function ActionCellView({
  cell,
  pillar,
  mode,
  print,
  weekCount,
  onCommit,
  onClick,
}: {
  cell: ActionCell
  pillar: Pillar
  mode: GridMode
  print?: GridProps['print']
  weekCount: number
  onCommit: (t: string) => void
  onClick?: () => void
}) {
  const c = COLOR_CLASSES[pillar.color]
  const showState = mode === 'track' || (print?.showProgress ?? false) || (mode === 'view' && !print)
  const score = cellScore(cell, new Map([[cell.id, weekCount]]))
  const done = showState && (cell.kind === 'habit' ? score >= 1 : cell.status === 'done')
  const paused = showState && cell.status === 'paused'
  const classes = `${cellBase} ${print ? 'rounded-[1.6mm]' : ''} ${c.border} ${done ? `${c.fill}` : 'bg-white'} ${paused ? 'opacity-45' : ''}`

  const content = (
    <>
      {mode === 'fill' ? (
        <EditableText value={cell.text} placeholder="action" onCommit={onCommit} className="font-semibold" />
      ) : (
        <span className="mandala-cell-text font-semibold">{cell.text}</span>
      )}
      {print?.style === 'tracking' && cell.text && (
        <span className="absolute top-[0.8mm] right-[0.8mm] flex h-[2.6mm] w-[2.6mm] items-center justify-center rounded-[0.6mm] border border-ink/50 text-[2.2mm] leading-none">
          {done ? '✓' : ''}
        </span>
      )}
      {showState && !print && cell.text && <StateBadge cell={cell} done={done} weekCount={weekCount} />}
      {showState && print?.style !== 'tracking' && print?.showProgress && done && (
        <span className="absolute top-[0.6mm] right-[1mm] text-[2.6mm] font-black">✓</span>
      )}
    </>
  )

  if (mode === 'track' && onClick && cell.text) {
    return (
      <button type="button" onClick={onClick} className={`${classes} cursor-pointer hover:shadow-md hover:-translate-y-px transition`} title="Update progress">
        {content}
      </button>
    )
  }
  return <div className={classes}>{content}</div>
}

function StateBadge({ cell, done, weekCount }: { cell: ActionCell; done: boolean; weekCount: number }) {
  if (cell.kind === 'habit') {
    const target = Math.max(1, cell.weeklyTarget ?? 3)
    const dots = Math.min(target, 7)
    return (
      <span className="absolute bottom-0.5 sm:bottom-1 left-0 right-0 flex justify-center gap-[2px]" aria-label={`${weekCount} of ${target} this week`}>
        {Array.from({ length: dots }, (_, i) => (
          <span key={i} className={`h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full ${i < weekCount ? 'bg-berry' : 'bg-ink/15'}`} />
        ))}
      </span>
    )
  }
  if (done) {
    return (
      <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 flex h-4 w-4 items-center justify-center rounded-full bg-berry text-[10px] text-white" aria-label="Done">
        ✓
      </span>
    )
  }
  if (cell.status === 'doing') {
    return <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" aria-label="In progress" />
  }
  return null
}

function ZoomGrid(props: GridProps) {
  const { chart, mode, weekCounts } = props
  const [focus, setFocus] = useState<number | null>(null)
  const style: CSSProperties = { fontSize: '13px' }

  if (focus === null) {
    return (
      <div style={style}>
        <CenterBlock {...props} mode={mode === 'fill' ? 'view' : mode} onPillarClick={(p) => setFocus(p)} />
        <p className="mt-3 text-center text-sm text-muted">Tap an area to {mode === 'fill' ? 'fill in' : 'see'} its 8 actions.</p>
      </div>
    )
  }

  const pillar = chart.pillars[focus]
  const pct = pillarProgress(pillar, weekCounts).percent
  return (
    <div style={style}>
      <div className="mb-3 flex items-center justify-between">
        <button className="rounded-xl px-3 py-1.5 font-bold hover:bg-black/5 cursor-pointer" onClick={() => setFocus(null)}>
          ← All areas
        </button>
        <span className="text-sm font-bold text-muted">{pct}% this area</span>
      </div>
      <PillarBlock {...props} pillar={pillar} p={focus} onPillarClick={undefined} />
      <div className="mt-3 flex justify-between">
        <button className="rounded-xl px-3 py-1.5 font-bold hover:bg-black/5 cursor-pointer" onClick={() => setFocus((focus + 7) % 8)}>
          ‹ Previous
        </button>
        <button className="rounded-xl px-3 py-1.5 font-bold hover:bg-black/5 cursor-pointer" onClick={() => setFocus((focus + 1) % 8)}>
          Next ›
        </button>
      </div>
    </div>
  )
}
