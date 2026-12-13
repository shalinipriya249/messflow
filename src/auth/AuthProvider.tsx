import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Role } from '../types'

const SESSION_KEY = 'messflow-session'

export interface AuthSession {
  role: Role
  name: string
  mode: 'demo'
}

export interface AuthAdapter {
  restore(): AuthSession | null
  signIn(role: Role): AuthSession
  signOut(): void
}

export const localDemoAuth: AuthAdapter = {
  restore() {
    const saved = localStorage.getItem(SESSION_KEY)
    if (!saved) return null
    try {
      const session = JSON.parse(saved) as AuthSession
      if (['student', 'admin', 'staff'].includes(session.role) && typeof session.name === 'string') return session
      localStorage.removeItem(SESSION_KEY)
      return null
    } catch {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
  },
  signIn(role) {
    const session: AuthSession = {
      role,
      name: role === 'student' ? 'Aarav Mehta' : role === 'admin' ? 'Priya Sharma' : 'Rohan Das',
      mode: 'demo',
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    return session
  },
  signOut() {
    localStorage.removeItem(SESSION_KEY)
  },
}

interface AuthContextValue {
  session: AuthSession | null
  signIn(role: Role): void
  signOut(): void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children, adapter = localDemoAuth }: { children: ReactNode; adapter?: AuthAdapter }) {
  const [session, setSession] = useState<AuthSession | null>(() => adapter.restore())

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) setSession(adapter.restore())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [adapter])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    signIn(role) {
      setSession(adapter.signIn(role))
    },
    signOut() {
      adapter.signOut()
      setSession(null)
    },
  }), [adapter, session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
