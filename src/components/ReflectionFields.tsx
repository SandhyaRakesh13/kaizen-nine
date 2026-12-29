import type { Reflection } from '../types'
import { Field, inputClass } from './ui'

export const REFLECTION_QUESTIONS: { key: keyof Reflection; label: string; hint: string; placeholder: string }[] = [
  {
    key: 'doneWhen',
    label: 'How will I know I have done it?',
    hint: 'Describe the finish line so clearly that anyone could check it.',
    placeholder: 'e.g. I can run 5 km without stopping and lift my body weight.',
  },
  {
    key: 'why',
    label: 'Why do I want it?',
    hint: 'Your reason is what keeps you going on hard days.',
    placeholder: 'e.g. To have energy for my kids and feel confident in my body.',
  },
  {
    key: 'strengths',
    label: 'What do I already have that helps?',
    hint: 'Skills, people, tools, time, habits: you are not starting from zero.',
    placeholder: 'e.g. A gym nearby, a supportive partner, I already walk daily.',
  },
]

export function ReflectionFields({ value, onChange }: { value: Reflection; onChange: (r: Reflection) => void }) {
  return (
    <div className="space-y-5">
      {REFLECTION_QUESTIONS.map((q) => (
        <Field key={q.key} label={q.label} hint={q.hint}>
          <textarea
            className={inputClass}
            rows={3}
            defaultValue={value[q.key]}
            placeholder={q.placeholder}
            onChange={(e) => onChange({ ...value, [q.key]: e.target.value })}
          />
        </Field>
      ))}
    </div>
  )
}
