import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ReflectionFields } from '../components/ReflectionFields'
import { Button, Field, inputClass } from '../components/ui'
import { chartFromTemplate, emptyChart } from '../lib/chart'
import { COLOR_CLASSES } from '../lib/colors'
import { saveChart } from '../lib/store'
import { BUNDLED_TEMPLATES, fetchTemplates } from '../lib/templates'
import type { Chart, Template } from '../types'

export default function NewGoal() {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<Template[]>(BUNDLED_TEMPLATES)
  const [draft, setDraft] = useState<Chart | null>(null)

  useEffect(() => {
    fetchTemplates().then(setTemplates)
  }, [])

  if (!draft) {
    return (
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Start a new goal</h1>
        <p className="mt-1 text-muted">Start from a blank chart, or use a ready-made example and make it your own.</p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button
            onClick={() => setDraft(emptyChart())}
            className="flex min-h-44 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-berry/40 bg-white p-5 text-center transition hover:border-berry hover:shadow-md cursor-pointer"
          >
            <span className="text-3xl">＋</span>
            <span className="mt-2 font-extrabold">Blank chart</span>
            <span className="text-sm text-muted">Start from scratch</span>
          </button>
          {templates.map((t) => (
            <button
              key={t.id}
              onClick={() => setDraft(chartFromTemplate(t))}
              className="rounded-3xl border border-line bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
            >
              <span className="text-xs font-bold uppercase tracking-wide text-berry">{t.category}</span>
              <span className="mt-1 block font-extrabold">{t.title}</span>
              <span className="mt-1 block text-sm text-muted">{t.description}</span>
              <span className="mt-3 flex flex-wrap gap-1">
                {t.chart.pillars.map((p) => (
                  <span key={p.title} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COLOR_CLASSES[p.color].fill}`}>
                    {p.title}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  const create = async () => {
    await saveChart(draft)
    navigate(`/goal/${draft.id}?mode=fill`)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <button className="mb-4 text-sm font-bold text-muted hover:text-berry cursor-pointer" onClick={() => setDraft(null)}>
        ← Choose a different start
      </button>
      <h1 className="text-2xl sm:text-3xl font-extrabold">Your goal</h1>
      <p className="mt-1 text-muted">Before you fill in the chart, take two minutes to get clear on these questions. You can change everything later.</p>

      <div className="mt-6 space-y-5 rounded-3xl border border-line bg-white p-5 sm:p-6">
        <Field label="What is your big goal?" hint="Short, specific, and with a date if you can.">
          <input
            className={`${inputClass} text-lg font-bold`}
            autoFocus
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="e.g. Get stronger physically & mentally by Dec 31"
          />
        </Field>
        <Field label="Target date (optional)">
          <input type="date" className={inputClass} value={draft.targetDate ?? ''} onChange={(e) => setDraft({ ...draft, targetDate: e.target.value || undefined })} />
        </Field>
        <ReflectionFields value={draft.reflection} onChange={(reflection) => setDraft((d) => (d ? { ...d, reflection } : d))} />
      </div>

      <div className="mt-6 flex justify-end">
        <Button variant="primary" className="px-6 py-3" disabled={!draft.title.trim()} onClick={create}>
          Continue to my chart →
        </Button>
      </div>
    </div>
  )
}
