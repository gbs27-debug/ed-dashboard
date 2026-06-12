// App shell: left nav, top bar with the global quick add bar, a notification
// bell counting items needing attention, and the signed-in user. The quick add
// is reachable from every screen, and the keyboard shortcut "n" opens it.

import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useDb, exportJSON } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import { ORG_NAME } from '../data/seed'
import { deriveFollowups } from '../lib/derive'
import { initials } from '../lib/format'
import QuickAdd from './QuickAdd'

const NAV = [
  { to: '/', label: 'Command Center', end: true },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/grants', label: 'Grants' },
  { to: '/contacts', label: 'Contacts' },
]

export default function Layout() {
  const db = useDb()
  const { user, signOut } = useAuth()
  const [quickOpen, setQuickOpen] = useState(false)
  const attention = deriveFollowups(db).length

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (e.key === 'n' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault()
        setQuickOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const download = () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ed-dashboard-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5 md:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">R</span>
          <span className="text-sm font-semibold text-ink">{ORG_NAME}</span>
        </div>
        <nav className="flex-1 space-y-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={download} className="btn-ghost mt-2 justify-start text-xs text-slate-400">
          Export all data
        </button>
        <p className="px-3 pt-2 text-[10px] leading-tight text-slate-300">
          Phase 1 on local data. Your data is yours, export anytime.
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur">
          <button onClick={() => setQuickOpen(true)} className="btn-primary">
            + Quick add
          </button>
          <span className="hidden text-xs text-slate-400 sm:inline">press “n”</span>
          <div className="flex-1" />
          <div className="relative" title={`${attention} items need attention`}>
            <span className="text-xl">🔔</span>
            {attention > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                {attention}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
              {user ? initials(user.name) : '?'}
            </span>
            <div className="hidden text-right leading-tight sm:block">
              <div className="text-xs font-medium text-ink">{user?.name}</div>
              <button onClick={signOut} className="text-[11px] text-slate-400 hover:text-slate-600">
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          <Outlet />
        </main>
      </div>

      {quickOpen && <QuickAdd onClose={() => setQuickOpen(false)} />}
    </div>
  )
}
