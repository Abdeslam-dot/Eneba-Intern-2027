import type { DataEnvelope, Order, OrderSummary, Paginated, SimulatedOutcome } from '../types/api'
import { apiRequest } from './apiClient'

/**
 * Starts checkout. Only the simulated payment outcome is sent: the server takes the items,
 * prices and keys from its own database.
 *  - resolves with the paid order (HTTP 201)
 *  - rejects with ApiError 402 (body.data = the failed order), 409 (sold out) or 422 (empty cart)
 */
export function checkout(simulate: SimulatedOutcome) {
  return apiRequest<DataEnvelope<Order>>('POST', '/checkout', { body: { simulate } })
}

export function getOrders(page = 1, signal?: AbortSignal) {
  return apiRequest<Paginated<OrderSummary>>('GET', '/orders', { params: { page: page > 1 ? page : undefined }, signal })
}

export function getOrder(id: number | string, signal?: AbortSignal) {
  return apiRequest<DataEnvelope<Order>>('GET', `/orders/${encodeURIComponent(String(id))}`, { signal })
}
