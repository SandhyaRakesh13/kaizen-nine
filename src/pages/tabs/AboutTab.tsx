import { ReflectionFields } from '../../components/ReflectionFields'
import { Field, inputClass } from '../../components/ui'
import { COLOR_CLASSES } from '../../lib/colors'
import { updateChart } from '../../lib/store'
import type { Chart } from '../../types'

export function AboutTab({ chart }: { chart: Chart }) {
  const save = (patch: Partial<Chart>) => updateChart(chart.id, (c) => ({ ...c, ...patch }))
  const pillarNotes = chart.pillars.filter((p) => p.doneWhen || p.why)

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
        <Field label="My big goal">
          <input className={`${inputClass} text-lg font-bold`} defaultValue={chart.title} onChange={(e) => save({ title: e.target.value })} />
        </Field>
        <Field label="Target date">
          <input type="date" className={inputClass} defaultValue={chart.targetDate} onChange={(e) => save({ targetDate: e.target.value || undefined })} />
        </Field>
        <ReflectionFields key={chart.id} value={chart.reflection} onChange={(reflection) => save({ reflection })} />
      </div>

      <aside className="space-y-4">
        <div className="rounded-3xl bg-berry p-5 text-white">
          <h3 className="font-extrabold">Read this when it gets hard</h3>
          <p className="mt-2 text-sm opacity-90">
            Your "why" is printed on your wall chart too. Re-reading it during your weekly review is one of the simplest ways to stay motivated.
          </p>
        </div>
        {pillarNotes.length > 0 && (
          <div className="rounded-3xl border border-line bg-white p-5">
            <h3 className="font-extrabold">Area notes</h3>
            <ul className="mt-3 space-y-3 text-sm">
              {pillarNotes.map((p) => (
                <li key={p.id}>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${COLOR_CLASSES[p.color].fill}`}>{p.title}</span>
                  {p.doneWhen && <p className="mt-1"><b>Done when:</b> {p.doneWhen}</p>}
                  {p.why && <p><b>Why:</b> {p.why}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="px-2 text-xs text-muted">Tip: in Track mode on the Chart tab, click an area to add its own "done when" and "why".</p>
      </aside>
    </div>
  )
}
