import { useState } from 'react'
import { cloudEnabled } from '../lib/supabase'
import { disableSharing, enableSharing, useSession } from '../lib/sync'
import type { Chart } from '../types'
import { Button, ButtonLink, inputClass, Modal } from './ui'

export function ShareModal({ chart, onClose }: { chart: Chart; onClose: () => void }) {
  const { session } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const link = chart.shareId ? `${window.location.origin}/s/${chart.shareId}` : ''

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title="Share this goal">
      <div className="space-y-4">
        <p className="text-sm text-muted">
          Share a read-only view of your chart with a friend, coach or accountability partner. They can see your plan and progress, but can't change anything.
        </p>
        {!cloudEnabled ? (
          <p className="rounded-2xl bg-paper p-4 text-sm">Sharing links need the cloud backup to be set up for this app. You can still print your chart or send a PDF.</p>
        ) : !session ? (
          <div className="rounded-2xl bg-paper p-4 text-sm">
            To share a link, sign in first (free). Your goals get backed up too.
            <div className="mt-3">
              <ButtonLink to="/account" variant="primary" size="sm">Sign in</ButtonLink>
            </div>
          </div>
        ) : chart.shareId ? (
          <>
            <div className="flex gap-2">
              <input className={inputClass} readOnly value={link} onFocus={(e) => e.target.select()} />
              <Button
                variant="primary"
                onClick={async () => {
                  await navigator.clipboard.writeText(link)
                  setCopied(true)
                }}
              >
                {copied ? 'Copied ✓' : 'Copy'}
              </Button>
            </div>
            <p className="text-xs text-muted">The shared view updates automatically when you change your chart.</p>
            <Button variant="danger" size="sm" disabled={busy} onClick={() => run(() => disableSharing(chart))}>
              Stop sharing
            </Button>
          </>
        ) : (
          <Button variant="primary" disabled={busy} onClick={() => run(() => enableSharing(chart))}>
            {busy ? 'Creating link…' : 'Create share link'}
          </Button>
        )}
        {error && <p className="text-sm text-red-700">{error}</p>}
      </div>
    </Modal>
  )
}
