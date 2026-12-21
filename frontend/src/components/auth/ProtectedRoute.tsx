import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { LoadingIndicator } from '../ui/LoadingIndicator'

/**
 * Wraps pages that need a signed-in user. Guests are sent to /login, remembering where they
 * wanted to go so they come back after signing in.
 *
 * This only improves the experience: the backend independently refuses these requests (401).
 */
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <LoadingIndicator label="Checking your session…" />
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />

  return children
}
