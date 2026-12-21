import { createContext } from 'react'
import type { Cart } from '../types/api'

export interface CartContextValue {
  cart: Cart | null
  loading: boolean
  error: Error | null
  itemCount: number
  /** Re-read the cart from the server in the background. */
  refresh: () => void
  /** Re-read the cart from the server; resolves with the fresh cart (null if loading failed). */
  reload: () => Promise<Cart | null>
  addItem: (offerId: number, quantity?: number) => Promise<Cart>
  updateQuantity: (itemId: number, quantity: number) => Promise<Cart>
  removeItem: (itemId: number) => Promise<Cart>
}

export const CartContext = createContext<CartContextValue | null>(null)
