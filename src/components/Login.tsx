// Phase 1 login. Mirrors the real flow (Google / magic link) but signs in
// against seeded users so the app works with no backend. When Supabase Auth is
// wired, replace the button handlers with supabase.auth calls. The role you pick
// here drives what the rest of the app lets you do.

import { useDb } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import { ORG_NAME } from '../data/seed'
import { initials } from '../lib/format'

export default function Login() {
  const db = useDb()
  const { signInAs } = useAuth()

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white">
            R
          </div>
          <h1 className="text-xl font-bold text-ink">{ORG_NAME}</h1>
          <p className="mt-1 text-sm text-slate-500">Executive Director Command Center</p>
        </div>

        <button className="btn-outline mb-2 w-full" disabled title="Wired when Supabase Auth is connected">
          Continue with Google
        </button>
        <button className="btn-outline mb-5 w-full" disabled title="Wired when Supabase Auth is connected">
          Email me a magic link
        </button>

        <div className="mb-3 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          demo sign in
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="space-y-2">
          {db.users.map((u) => (
            <button
              key={u.id}
              onClick={() => signInAs(u.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-left hover:border-brand-300 hover:bg-brand-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
                {initials(u.name)}
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium text-ink">{u.name}</span>
                <span className="block text-xs text-slate-400">{u.email}</span>
              </span>
              <span className="chip bg-slate-100 text-slate-500">{u.role}</span>
            </button>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Running on local seed data. No account required.
        </p>
      </div>
    </div>
  )
}
