import { useEffect, useRef } from 'react'

/** Inline, auto-saving text that stays vertically centred inside a grid cell. */
export function EditableText({
  value,
  onCommit,
  placeholder,
  className = '',
}: {
  value: string
  onCommit: (text: string) => void
  placeholder: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const last = useRef(value)

  useEffect(() => {
    const el = ref.current
    last.current = value
    if (el && document.activeElement !== el && el.innerText !== value) el.innerText = value
  }, [value])

  const commit = () => {
    clearTimeout(timer.current)
    const text = (ref.current?.innerText ?? '').replace(/\s+/g, ' ').trim()
    if (text !== last.current) {
      last.current = text
      onCommit(text)
    }
  }

  return (
    <div
      ref={ref}
      role="textbox"
      aria-label={placeholder}
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      data-placeholder={placeholder}
      spellCheck
      onInput={() => {
        clearTimeout(timer.current)
        timer.current = setTimeout(commit, 500)
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          ref.current?.blur()
        }
      }}
      className={`editable w-full outline-none cursor-text ${className}`}
    />
  )
}
