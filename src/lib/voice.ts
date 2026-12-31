import { useEffect, useRef, useState } from 'react'

/* ---------- Speech recognition (free, built into Chrome, Edge and Safari) ---------- */

interface RecognitionResultList {
  length: number
  [i: number]: { isFinal: boolean; 0: { transcript: string } }
}
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex: number; results: RecognitionResultList }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

function recognitionClass(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const speechSupported = recognitionClass() !== null

export function useSpeech(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const rec = useRef<Recognition | null>(null)
  const finalText = useRef('')
  const onFinalRef = useRef(onFinal)

  useEffect(() => {
    onFinalRef.current = onFinal
  }, [onFinal])

  useEffect(() => () => rec.current?.stop(), [])

  const start = () => {
    const Rec = recognitionClass()
    if (!Rec) return
    setError('')
    setInterim('')
    finalText.current = ''
    const r = new Rec()
    r.lang = navigator.language || 'en-US'
    r.continuous = true
    r.interimResults = true
    r.onresult = (e) => {
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText.current += ` ${res[0].transcript}`
        else live += res[0].transcript
      }
      setInterim(`${finalText.current} ${live}`.trim())
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setError('Microphone access was blocked. Allow it in your browser settings, or type instead.')
      else if (e.error !== 'no-speech' && e.error !== 'aborted') setError('Could not hear that clearly. Try again or type instead.')
    }
    r.onend = () => {
      setListening(false)
      const text = finalText.current.trim()
      if (text) onFinalRef.current(text)
    }
    rec.current = r
    r.start()
    setListening(true)
  }

  const stop = () => rec.current?.stop()

  return { listening, interim, error, start, stop }
}
