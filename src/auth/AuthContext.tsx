// Auth for Phase 1. Local sign in against the seeded users so the app is usable
// with no backend. The login screen mimics the real flow (pick who you are,
// "send magic link" / "continue with Google") so swapping in Supabase Auth later
// is a contained change: replace signIn() with supabase.auth and keep the rest.

import { createContext, useContext, useState, type ReactNode } from 'react'
import { getCurrentUser, setCurrentUser, useDb } from '../data/store'
import type { User, UserRole } from '../data/types'

interface AuthState {
  user: User | null
  signInAs: (userId: string) => void
  signOut: () => void
  can: (minimum: UserRole) => boolean
}

const SESSION_KEY = 'ed-dashboard-session'
const roleRank: Record<UserRole, number> = { viewer: 0, member: 1, admin: 2 }

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const db = useDb()
  const [signedInId, setSignedInId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  })

  const user = signedInId ? db.users.find((u) => u.id === signedInId) ?? null : null

  const signInAs = (userId: string) => {
    setSignedInId(userId)
    setCurrentUser(userId)
    try {
      localStorage.setItem(SESSION_KEY, userId)
    } catch {
      /* ignore */
    }
  }

  const signOut = () => {
    setSignedInId(null)
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      /* ignore */
    }
  }

  const can = (minimum: UserRole) => {
    const u = user ?? getCurrentUser()
    if (!u) return false
    return roleRank[u.role] >= roleRank[minimum]
  }

  return <Ctx.Provider value={{ user, signInAs, signOut, can }}>{children}</Ctx.Provider>
}

export function useAuth(): AuthState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used inside AuthProvider')
  return v
}
