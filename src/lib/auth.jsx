import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { sb } from './supabase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(undefined) // undefined = loading, null = none
  const [recovery, setRecovery] = useState(false)

  const loadProfile = useCallback(async (s) => {
    if (!s) { setProfile(null); return }
    setProfile((p) => (p && p.id === s.user.id ? p : undefined))
    const { data } = await sb.from('profiles').select('id, email, is_admin, disabled_at').eq('id', s.user.id).maybeSingle()
    setProfile(data ?? null)
  }, [])

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setSession(data.session); loadProfile(data.session) })
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
      // Defer: supabase-js warns against awaiting queries inside this callback.
      setTimeout(() => loadProfile(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const value = {
    session, user: session?.user ?? null, profile, recovery, setRecovery,
    loading: session === undefined || (!!session && profile === undefined),
    signOut: () => sb.auth.signOut(),
  }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
