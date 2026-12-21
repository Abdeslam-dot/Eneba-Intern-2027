import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
 *
 * The server is the only source of truth: this is just a copy of the last cart the API
 * returned. Every change goes to the API and the returned cart replaces the copy, and the
 * copy is re-read from the server whenever it may be out of date:
 *  - when a (different) user signs in,
 *  - when the Cart or Checkout page opens (they call reload()),
 *  - when the browser tab becomes visible again (the cart may have changed in another
 *    tab or device, e.g. an order was paid there).
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<CartState | null>(null)
  // Responses can arrive out of order (a slow GET after a quick "add"): only the newest wins.
  const latestRequest = useRef(0)

  const track = useCallback(
    async (request: Promise<{ data: Cart }>, options: { keepCartOnError?: boolean } = {}): Promise<Cart> => {
      // Right after sign-in this callback can still be the signed-out one: send the request
      // anyway; the cart is then (re)loaded as soon as the new user is known.
      if (!user) return (await request).data
      const id = ++latestRequest.current
      try {
        const { data } = await request
        if (id === latestRequest.current) setState({ userId: user.id, cart: data, error: null })
        return data
      } catch (error) {
        const aborted = error instanceof DOMException && error.name === 'AbortError'
        // A failed change or background re-check keeps the last known cart; the caller shows
        // the error (e.g. "sold out" next to the button).
        if (!aborted && !options.keepCartOnError && id === latestRequest.current) {
          setState({ userId: user.id, cart: null, error: error as Error })
        }
        throw error
      }
    },
    [user],
  )

  /** Re-read the cart from the server. Resolves with the fresh cart (null if it failed). */
  const reload = useCallback(
    (options: { keepCartOnError?: boolean } = {}) => (user ? track(cartApi.getCart(), options).catch(() => null) : Promise.resolve(null)),
    [user, track],
  )

  // Load the cart whenever a (different) user signs in.
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    track(cartApi.getCart(controller.signal)).catch(() => undefined)
    return () => controller.abort()
  }, [user, track])

  // Coming back to the tab: the cart may have changed elsewhere, so re-check it.
  useEffect(() => {
    if (!user) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void reload({ keepCartOnError: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [user, reload])

  // State that belongs to a previous user (after logout / login as someone else) is ignored.
  const current = user && state?.userId === user.id ? state : null

  const value = useMemo<CartContextValue>(
    () => ({
      cart: current?.cart ?? null,
      loading: user !== null && current === null,
      error: current?.error ?? null,
      itemCount: current?.cart?.summary.items_count ?? 0,
      refresh: () => void reload(),
      reload, // stable while the same user is signed in (pages use it in effects)
      addItem: (offerId, quantity = 1) => track(cartApi.addCartItem(offerId, quantity), { keepCartOnError: true }),
      updateQuantity: (itemId, quantity) => track(cartApi.updateCartItem(itemId, quantity), { keepCartOnError: true }),
      removeItem: (itemId) => track(cartApi.removeCartItem(itemId), { keepCartOnError: true }),
    }),
    [current, user, track, reload],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
