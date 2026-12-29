import { NavLink, Outlet, Link } from 'react-router-dom'
import { cloudEnabled } from '../lib/supabase'
import { useSession, useSyncStatus } from '../lib/sync'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 whitespace-nowrap font-extrabold text-lg">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span>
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
      <Link to="/account" className="hidden sm:inline text-xs font-bold text-muted hover:text-berry">
        Saved on this device · Back up
      </Link>
    )
  }
  const label = status === 'syncing' ? 'Syncing…' : status === 'error' ? 'Sync problem' : 'Backed up'
  return (
    <Link to="/account" className={`text-xs font-bold ${status === 'error' ? 'text-red-600' : 'text-muted'} hover:text-berry`}>
      {status === 'syncing' ? '⟳' : status === 'error' ? '⚠' : '☁'} <span className="hidden sm:inline">{label}</span>
    </Link>
  )
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-xl px-3 py-1.5 text-sm font-bold transition-colors ${isActive ? 'bg-white shadow-sm text-ink' : 'text-muted hover:text-ink'}`

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navClass}>Goals</NavLink>
            <NavLink to="/how-it-works" className={navClass}>
              <span className="sm:hidden">Guide</span>
              <span className="hidden sm:inline">How it works</span>
            </NavLink>
            <NavLink to="/account" className={navClass}>Account</NavLink>
            <span className="ml-2"><SyncBadge /></span>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>
      <footer className="no-print py-6 text-center text-xs text-muted">
        Kaizen Nine · one goal, eight areas, sixty-four small steps
      </footer>
    </div>
  )
}
