import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import * as cartApi from '../services/cart'
import type { Cart } from '../types/api'
import { CartContext, type CartContextValue } from './cartContext'

interface CartState {
  userId: number
  cart: Cart | null
  error: Error | null
}

/**
 * Shares the server-side cart with the app (header badge, cart page, product page).
 * Every change goes to the API, and the cart returned by the server replaces the local copy,
 * so totals are always the server's numbers.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<CartState | null>(null)
  const [attempt, setAttempt] = useState(0)

  // Load the cart whenever a (different) user signs in.
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    cartApi
      .getCart(controller.signal)
      .then(({ data }) => setState({ userId: user.id, cart: data, error: null }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ userId: user.id, cart: null, error: error as Error })
      })
    return () => controller.abort()
  }, [user, attempt])

  // State that belongs to a previous user (after logout / login as someone else) is ignored.
  const current = user && state?.userId === user.id ? state : null

  const apply = useCallback(
    async (request: Promise<{ data: Cart }>) => {
      const { data } = await request
      if (user) setState({ userId: user.id, cart: data, error: null })
      return data
    },
    [user],
  )

  const value = useMemo<CartContextValue>(
    () => ({
      cart: current?.cart ?? null,
      loading: user !== null && current === null,
      error: current?.error ?? null,
      itemCount: current?.cart?.summary.items_count ?? 0,
      refresh: () => setAttempt((n) => n + 1),
      addItem: (offerId, quantity = 1) => apply(cartApi.addCartItem(offerId, quantity)),
      updateQuantity: (itemId, quantity) => apply(cartApi.updateCartItem(itemId, quantity)),
      removeItem: (itemId) => apply(cartApi.removeCartItem(itemId)),
    }),
    [current, user, apply],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
