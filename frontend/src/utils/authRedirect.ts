/**
 * What the login/register pages remember about where the user came from.
 * - from: page to return to after signing in
 * - addOfferId: an offer the guest tried to add to the cart; it is added right after login
 */
export interface AuthRedirectState {
  from?: string
  addOfferId?: number
}

export function readAuthRedirect(state: unknown): AuthRedirectState {
  if (!state || typeof state !== 'object') return {}
  const { from, addOfferId } = state as Record<string, unknown>
  return {
    // Only accept internal paths, never a full URL (prevents redirecting to another site).
    from: typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : undefined,
    addOfferId: typeof addOfferId === 'number' ? addOfferId : undefined,
  }
}
