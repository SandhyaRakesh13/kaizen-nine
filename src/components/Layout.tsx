import { useState } from 'react'
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { useInstall } from '../lib/install'
import { cloudEnabled } from '../lib/supabase'
import { useSession, useSyncStatus } from '../lib/sync'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 whitespace-nowrap font-extrabold text-lg" aria-label="Kaizen Nine home">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className="hidden sm:inline">
        Kaizen <span className="text-berry">Nine</span>
      </span>
    </Link>
  )
}

function SyncBadge() {
  const { session } = useSession()
  const { status } = useSyncStatus()
  if (!cloudEnabled) return null
  if (!session) {
    return (
      <Link to="/account" className="hidden md:inline text-xs font-bold text-muted hover:text-berry">
        Saved on this device · Back up
      </Link>
    )
  }
  const label = status === 'syncing' ? 'Syncing…' : status === 'error' ? 'Sync problem' : 'Backed up'
  return (
    <Link to="/account" className={`text-xs font-bold ${status === 'error' ? 'text-red-600' : 'text-muted'} hover:text-berry`}>
      {status === 'syncing' ? '⟳' : status === 'error' ? '⚠' : '☁'} <span className="hidden md:inline">{label}</span>
    </Link>
  )
}

function InstallBanner() {
  const { installed, platform } = useInstall()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('install-banner-dismissed') === '1')
  if (installed || dismissed || platform === 'desktop' || pathname === '/install' || pathname.startsWith('/s/')) return null
  return (
    <div className="no-print border-b border-line bg-k-yellow/60">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 text-sm">
        <img src="/pwa-64x64.png" alt="" className="h-8 w-8 rounded-lg" />
        <span className="flex-1 font-semibold">Add Kaizen Nine to your Home Screen for one-tap check-ins.</span>
        <Link to="/install" className="rounded-xl bg-berry px-3 py-1.5 font-bold text-white">Install</Link>
        <button
          aria-label="Dismiss"
          className="px-1 text-lg text-muted cursor-pointer"
          onClick={() => {
            localStorage.setItem('install-banner-dismissed', '1')
            setDismissed(true)
          }}
        >
          ×
        </button>
      </div>
    </div>
  )
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-xl px-2.5 sm:px-3 py-1.5 text-sm font-bold transition-colors ${isActive ? 'bg-white shadow-sm text-ink' : 'text-muted hover:text-ink'}`

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-0.5 sm:gap-1">
            <NavLink to="/today" className={navClass}>Today</NavLink>
            <NavLink to="/" end className={navClass}>Goals</NavLink>
            <NavLink to="/how-it-works" className={navClass}>
              <span className="sm:hidden">Guide</span>
              <span className="hidden sm:inline">How it works</span>
            </NavLink>
            <NavLink to="/account" className={navClass}>Account</NavLink>
            <span className="ml-1 sm:ml-2"><SyncBadge /></span>
          </nav>
        </div>
      </header>
      <InstallBanner />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>
      <footer className="no-print py-6 text-center text-xs text-muted">
        Kaizen Nine · one goal, eight areas, sixty-four small steps ·{' '}
        <Link to="/install" className="font-bold hover:text-berry">Get the app</Link>
      </footer>
    </div>
  )
}
