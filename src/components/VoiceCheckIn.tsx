import { useMemo, useState } from 'react'
import { COLOR_CLASSES } from '../lib/colors'
import { candidatesFrom, matchSpoken, type Suggestion } from '../lib/matcher'
import { setCheckIn, updateCell } from '../lib/store'
import { speechSupported, useSpeech } from '../lib/voice'
import type { Chart } from '../types'
import { Button, inputClass } from './ui'

export function VoiceCheckIn({ charts, loggedToday }: { charts: Chart[]; loggedToday: Set<string> }) {
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ suggestions: Suggestion[]; unmatched: string[] } | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [message, setMessage] = useState('')
  const candidates = useMemo(() => candidatesFrom(charts), [charts])

  const analyse = (spoken: string) => {
    setText(spoken)
    setMessage('')
    const r = matchSpoken(spoken, candidates, loggedToday)
    setResult(r)
    setSelected(new Set(r.suggestions.filter((s) => !s.alreadyLogged).map((s) => s.cell.id)))
  }

  const speech = useSpeech(analyse)

  const confirm = async () => {
    const chosen = result?.suggestions.filter((s) => selected.has(s.cell.id)) ?? []
    for (const s of chosen) {
      if (s.cell.kind === 'habit') await setCheckIn(s.chartId, s.cell.id, true)
      else await updateCell(s.chartId, s.cell.id, { status: 'done' })
    }
    setMessage(`Logged ${chosen.length} ${chosen.length === 1 ? 'update' : 'updates'}. Nice work! 🎉`)
    setResult(null)
    setText('')
  }

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-start gap-4">
        {speechSupported && (
          <button
            onClick={() => (speech.listening ? speech.stop() : speech.start())}
            aria-label={speech.listening ? 'Stop listening' : 'Start voice check-in'}
            className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-white shadow-md transition cursor-pointer ${
              speech.listening ? 'bg-red-500' : 'bg-berry hover:bg-berry-dark'
            }`}
          >
            {speech.listening && <span className="absolute inset-0 animate-ping rounded-full bg-red-400/60" />}
            <svg className="relative h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {speech.listening ? (
                <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
              ) : (
                <>
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </>
              )}
            </svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold">{speechSupported ? 'Tell me what you did' : 'What did you do today?'}</h2>
          <p className="text-sm text-muted">
            {speech.listening
              ? 'Listening… tap the button again when you are finished.'
              : speechSupported
                ? 'Tap the mic and say it naturally, e.g. "I went to the gym, drank 2 litres of water and booked my form check."'
                : 'Type it naturally, or tap the mic on your keyboard to speak.'}
          </p>
        </div>
      </div>

      {speech.listening && speech.interim && <p className="mt-4 rounded-2xl bg-paper p-3 italic">"{speech.interim}"</p>}
      {speech.error && <p className="mt-3 text-sm text-red-700">{speech.error}</p>}

      {!speech.listening && (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) analyse(text)
          }}
        >
          <input
            className={inputClass}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. walked 8000 steps and meditated"
            aria-label="What did you do today?"
          />
          <Button type="submit" disabled={!text.trim()}>Check</Button>
        </form>
      )}

      {result && (
        <div className="mt-4">
          {result.suggestions.length === 0 ? (
            <p className="rounded-2xl bg-paper p-4 text-sm">
              I couldn't match that to any of your actions. Try using words from your chart, like the name of the habit.
            </p>
          ) : (
            <>
              <p className="mb-2 text-sm font-bold">Is this right? Untick anything that's wrong.</p>
              <ul className="space-y-2">
                {result.suggestions.map((s) => (
                  <li key={s.cell.id}>
                    <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 ${selected.has(s.cell.id) ? 'border-berry bg-berry/5' : 'border-line'}`}>
                      <input type="checkbox" className="h-5 w-5 accent-[#9b2d4a]" checked={selected.has(s.cell.id)} onChange={() => toggle(s.cell.id)} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{s.cell.text}</span>
                        <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                          <span className={`rounded-full px-2 py-0.5 font-bold text-ink ${COLOR_CLASSES[s.color].fill}`}>{s.pillarTitle}</span>
                          <span className="truncate">{s.chartTitle}</span>
                          <span>· {s.cell.kind === 'habit' ? (s.alreadyLogged ? 'already logged today' : 'log for today') : 'mark done'}</span>
                        </span>
                        <span className="block text-xs italic text-muted">you said: "{s.clause}"</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.unmatched.length > 0 && result.suggestions.length > 0 && (
            <p className="mt-2 text-xs text-muted">Didn't match: {result.unmatched.map((u) => `"${u}"`).join(', ')}</p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResult(null)}>Cancel</Button>
            {result.suggestions.length > 0 && (
              <Button variant="primary" disabled={selected.size === 0} onClick={confirm}>
                Log {selected.size} {selected.size === 1 ? 'update' : 'updates'}
              </Button>
            )}
          </div>
        </div>
      )}

      {message && <p className="mt-4 rounded-2xl bg-k-green/60 p-3 text-sm font-bold">{message}</p>}
    </section>
  )
}
