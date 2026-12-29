import { useEffect, useRef, useState } from 'react'
import { getMeta } from '../db'
import { Button, inputClass } from '../components/ui'
import { exportBackup, importBackup } from '../lib/backup'
import { formatDate } from '../lib/dates'
import { cloudEnabled, supabase } from '../lib/supabase'
import { signOut, syncNow, useSession, useSyncStatus } from '../lib/sync'

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold">Account & backup</h1>
      <CloudCard />
      <BackupCard />
      <StorageCard />
    </div>
  )
}

function CloudCard() {
  const { session } = useSession()
  const { status, lastError } = useSyncStatus()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [lastSynced, setLastSynced] = useState<string>()

  useEffect(() => {
    getMeta('lastSynced').then(setLastSynced)
  }, [status])

  if (!cloudEnabled) {
    return (
      <section className="rounded-3xl border border-line bg-white p-6">
        <h2 className="text-lg font-extrabold">Cloud backup</h2>
        <p className="mt-1 text-sm text-muted">
          Cloud backup isn't set up for this copy of the app yet. Your goals are saved on this device. Use "Download a backup" below to keep a copy safe.
        </p>
      </section>
    )
  }

  if (session) {
    return (
      <section className="rounded-3xl border border-line bg-white p-6">
        <h2 className="text-lg font-extrabold">Cloud backup is on ☁</h2>
        <p className="mt-1 text-sm text-muted">
          Signed in as <b className="text-ink">{session.user.email}</b>. Your goals are backed up and synced to any device where you sign in.
        </p>
        <p className="mt-3 text-sm">
          {status === 'syncing' ? 'Syncing…' : status === 'error' ? <span className="text-red-700">Sync problem: {lastError}</span> : `Last synced ${lastSynced ? formatDate(lastSynced, { dateStyle: 'medium' } as Intl.DateTimeFormatOptions) : 'just now'}`}
        </p>
        <div className="mt-4 flex gap-2">
          <Button onClick={() => syncNow()}>Sync now</Button>
          <Button variant="ghost" onClick={() => signOut()}>Sign out</Button>
        </div>
      </section>
    )
  }

  const send = async () => {
    setError('')
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/account` } })
    if (error) setError(error.message)
    else setSent(true)
  }

  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h2 className="text-lg font-extrabold">Back up & sync (free)</h2>
      <p className="mt-1 text-sm text-muted">
        Right now your goals live only on this device. Sign in to keep them safe if you clear your browser, use them on your phone and computer, and share
        charts with others. No password needed: we email you a sign-in link.
      </p>
      {sent ? (
        <p className="mt-4 rounded-2xl bg-k-green/60 p-4 text-sm font-semibold">Check your inbox for a sign-in link from Kaizen Nine. Open it on this device.</p>
      ) : (
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          <input type="email" required className={inputClass} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button variant="primary" type="submit">Send link</Button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  )
}

function BackupCard() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')

  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h2 className="text-lg font-extrabold">Backup file</h2>
      <p className="mt-1 text-sm text-muted">Download all your goals, check-ins, reviews and history as one file. You can load it back on any device.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => exportBackup()}>⬇ Download a backup</Button>
        <Button onClick={() => fileRef.current?.click()}>⬆ Restore from a file</Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            try {
              const n = await importBackup(file)
              setMessage(`Restored ${n} item${n === 1 ? '' : 's'}.`)
            } catch (err) {
              setMessage(err instanceof Error ? err.message : 'Could not read that file.')
            }
            e.target.value = ''
          }}
        />
      </div>
      {message && <p className="mt-3 text-sm font-semibold">{message}</p>}
    </section>
  )
}

function StorageCard() {
  const [persisted, setPersisted] = useState<boolean | null>(null)
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null))
  }, [])
  return (
    <section className="rounded-3xl border border-line bg-white p-6 text-sm">
      <h2 className="text-lg font-extrabold">On this device</h2>
      <p className="mt-1 text-muted">
        {persisted
          ? 'Your browser has agreed to keep this app\'s data permanently. It will only be removed if you clear site data yourself.'
          : 'Your goals are saved in this browser. Clearing browsing data will remove them, so sign in or download a backup to keep them safe.'}
      </p>
      <p className="mt-2 text-muted">Tip: install Kaizen Nine as an app from your browser menu ("Install app" or "Add to Home Screen").</p>
    </section>
  )
}
