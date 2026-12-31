import { useState, type ReactNode } from 'react'
import { Button, ButtonLink } from '../components/ui'
import { useInstall, type Platform } from '../lib/install'

const SHARE_ICON = (
  <svg className="inline h-5 w-5 align-text-bottom text-[#007aff]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Share">
    <path d="M12 3v12M7 8l5-5 5 5" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)

const STEPS: Record<Platform, { title: string; steps: ReactNode[] }> = {
  ios: {
    title: 'iPhone & iPad',
    steps: [
      <>Open this page in <b>Safari</b>.</>,
      <>Tap the <b>Share</b> button {SHARE_ICON} at the bottom (or top) of the screen.</>,
      <>Scroll down and tap <b>Add to Home Screen</b>.</>,
      <>Tap <b>Add</b>. Kaizen Nine now has its own icon on your Home Screen.</>,
    ],
  },
  android: {
    title: 'Android',
    steps: [
      <>Open this page in <b>Chrome</b>.</>,
      <>Tap the <b>Install</b> button above, or tap the menu <b>⋮</b> at the top right.</>,
      <>Choose <b>Install app</b> (or <b>Add to Home screen</b>).</>,
      <>Tap <b>Install</b>. Kaizen Nine appears with your other apps.</>,
    ],
  },
  desktop: {
    title: 'Computer',
    steps: [
      <>Open this page in <b>Chrome</b> or <b>Edge</b>.</>,
      <>Click the <b>Install</b> button above, or the install icon <b>⊕</b> at the right of the address bar.</>,
      <>Click <b>Install</b>. Kaizen Nine opens in its own window and appears in your Start menu or Dock.</>,
    ],
  },
}

export default function InstallPage() {
  const { canPrompt, installed, platform, prompt } = useInstall()
  const [shown, setShown] = useState<Platform>(platform)
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/install`

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <img src="/pwa-192x192.png" alt="" className="mx-auto h-20 w-20 rounded-3xl shadow-md" />
        <h1 className="mt-4 text-3xl font-extrabold">Get the Kaizen Nine app</h1>
        <p className="mt-2 text-muted">Free. No app store needed. Works offline, opens from your Home Screen, and takes seconds to install.</p>
      </div>

      {installed ? (
        <div className="mt-8 rounded-3xl bg-k-green/60 p-6 text-center">
          <p className="text-lg font-extrabold">You're using the app 🎉</p>
          <ButtonLink to="/today" variant="primary" className="mt-4">Go to Today</ButtonLink>
        </div>
      ) : (
        <>
          {canPrompt && (
            <div className="mt-8 text-center">
              <Button variant="primary" className="px-8 py-3 text-lg" onClick={() => prompt()}>
                📲 Install Kaizen Nine
              </Button>
            </div>
          )}

          <div className="mt-8 rounded-3xl border border-line bg-white p-6">
            <div className="mb-4 flex flex-wrap gap-2" role="tablist">
              {(Object.keys(STEPS) as Platform[]).map((p) => (
                <button
                  key={p}
                  role="tab"
                  aria-selected={shown === p}
                  onClick={() => setShown(p)}
                  className={`rounded-xl px-4 py-1.5 text-sm font-bold cursor-pointer ${shown === p ? 'bg-ink text-white' : 'bg-paper text-muted'}`}
                >
                  {STEPS[p].title}
                </button>
              ))}
            </div>
            <ol className="space-y-3">
              {STEPS[shown].steps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-berry text-sm font-extrabold text-white">{i + 1}</span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
            {shown === 'ios' && (
              <p className="mt-4 text-xs text-muted">Apple doesn't allow one-tap installs from websites, so these few taps are the only way on iPhone.</p>
            )}
          </div>
        </>
      )}

      <div className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-extrabold">Share with friends</h2>
        <p className="mt-1 text-sm text-muted">Send this link. It opens these install steps for whichever phone they have.</p>
        <div className="mt-3 flex gap-2">
          <input className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm" readOnly value={link} onFocus={(e) => e.target.select()} />
          <Button
            variant="primary"
            onClick={async () => {
              if (navigator.share) await navigator.share({ title: 'Kaizen Nine', text: 'Plan your goals with a Mandala Chart', url: link }).catch(() => {})
              else {
                await navigator.clipboard.writeText(link)
                setCopied(true)
              }
            }}
          >
            {copied ? 'Copied ✓' : 'Share'}
          </Button>
        </div>
      </div>
    </div>
  )
}
