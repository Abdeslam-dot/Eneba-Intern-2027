import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getAuthToken, setAuthToken, setUnauthorizedHandler } from '../services/apiClient'
import * as authApi from '../services/auth'
import type { User } from '../types/api'
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'

/**
 * Holds who is signed in and shares it with the whole app through React Context.
 *
 * Remember: this is only about what the UI shows. The real protection is on the backend:
 * every protected endpoint checks the token itself and answers 401 without it.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // With a stored token we must ask the API whether it is still valid before deciding.
  const [checking, setChecking] = useState(() => getAuthToken() !== null)

  const signOutLocally = useCallback(() => {
    setAuthToken(null)
    setUser(null)
  }, [])

  // Restore the session on page load.
  useEffect(() => {
    if (!getAuthToken()) return
    const controller = new AbortController()
    authApi
      .getCurrentUser(controller.signal)
      .then(({ data }) => setUser(data))
      .catch(() => {
        if (!controller.signal.aborted) setAuthToken(null) // expired or revoked token
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false)
      })
    return () => controller.abort()
  }, [])

  // If any request later gets 401 (token expired), sign out in the UI too.
  useEffect(() => {
    setUnauthorizedHandler(signOutLocally)
    return () => setUnauthorizedHandler(null)
  }, [signOutLocally])

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login(email, password)
    setAuthToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (input: authApi.RegisterInput) => {
    const { data } = await authApi.register(input)
    setAuthToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout() // revoke the token on the server
    } finally {
      signOutLocally() // even if the server is unreachable, forget the token locally
    }
  }, [signOutLocally])

  const status: AuthStatus = checking ? 'loading' : user ? 'authenticated' : 'guest'

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout }),
    [user, status, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
