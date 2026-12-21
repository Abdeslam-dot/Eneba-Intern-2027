import type { Cart, DataEnvelope } from '../types/api'
import { apiRequest } from './apiClient'

// Every cart call returns the full recalculated cart from the server.

export function getCart(signal?: AbortSignal) {
  return apiRequest<DataEnvelope<Cart>>('GET', '/cart', { signal })
}

/** Only the offer id and quantity are sent: the price always comes from the server. */
export function addCartItem(offerId: number, quantity = 1) {
  return apiRequest<DataEnvelope<Cart>>('POST', '/cart/items', { body: { offer_id: offerId, quantity } })
}

export function updateCartItem(itemId: number, quantity: number) {
  return apiRequest<DataEnvelope<Cart>>('PATCH', `/cart/items/${itemId}`, { body: { quantity } })
}

export function removeCartItem(itemId: number) {
  return apiRequest<DataEnvelope<Cart>>('DELETE', `/cart/items/${itemId}`)
}
