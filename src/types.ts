export type ColorKey =
  | 'pink'
  | 'yellow'
  | 'blue'
  | 'lavender'
  | 'peach'
  | 'green'
  | 'rose'
  | 'teal'

export type CellKind = 'task' | 'habit'
export type CellStatus = 'todo' | 'doing' | 'done' | 'paused'

export interface ActionCell {
  id: string
  text: string
  kind: CellKind
  status: CellStatus
  /** Habits only: how many times per week counts as "on track". */
  weeklyTarget?: number
  dueDate?: string
  notes?: string
  completedAt?: string
}

export interface Pillar {
  id: string
  title: string
  color: ColorKey
  /** Always exactly 8 actions. */
  actions: ActionCell[]
  doneWhen?: string
  why?: string
}

export interface Reflection {
  doneWhen: string
  why: string
  strengths: string
}

/** Fields shared by every record that syncs to the cloud. */
export interface SyncMeta {
  id: string
  updatedAt: string
  deleted?: boolean
  dirty?: 0 | 1
}

export interface Chart extends SyncMeta {
  title: string
  targetDate?: string
  reflection: Reflection
  /** Always exactly 8 pillars. */
  pillars: Pillar[]
  createdAt: string
  archived?: boolean
  shareId?: string
}

export interface CheckIn extends SyncMeta {
  chartId: string
  cellId: string
  /** Local calendar date, YYYY-MM-DD. */
  date: string
}

export interface Snapshot extends SyncMeta {
  chartId: string
  label: string
  createdAt: string
  data: Chart
  auto?: boolean
}

export interface Review extends SyncMeta {
  chartId: string
  /** Monday of the reviewed week, YYYY-MM-DD. */
  weekOf: string
  wins: string
  stuck: string
  changes: string
  createdAt: string
}

export interface Template {
  id: string
  title: string
  description: string
  category: string
  chart: Pick<Chart, 'title' | 'reflection'> & {
    pillars: { title: string; color: ColorKey; actions: { text: string; kind?: CellKind; weeklyTarget?: number }[] }[]
  }
}
