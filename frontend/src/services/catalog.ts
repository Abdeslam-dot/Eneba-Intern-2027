import type { DataEnvelope, Filters, Offer, Paginated, ProductCard, ProductDetails, SortOption } from '../types/api'
import { apiGet } from './apiClient'

export interface ProductQuery {
  q?: string
  platform?: string[]
  region?: string[]
  category?: string[]
  min_price?: string
  max_price?: string
  in_stock?: boolean
  sort?: SortOption
  page?: number
  per_page?: number
}

export function getProducts(query: ProductQuery, signal?: AbortSignal) {
  return apiGet<Paginated<ProductCard>>('/products', { ...query, in_stock: query.in_stock ? 1 : undefined }, signal)
}

export function getProduct(slug: string, signal?: AbortSignal) {
  return apiGet<DataEnvelope<ProductDetails>>(`/products/${encodeURIComponent(slug)}`, {}, signal)
}

export function getOffers(slug: string, signal?: AbortSignal) {
  return apiGet<DataEnvelope<Offer[]>>(`/products/${encodeURIComponent(slug)}/offers`, {}, signal)
}

export function searchProducts(q: string, limit = 6, signal?: AbortSignal) {
  return apiGet<DataEnvelope<ProductCard[], { query: string; count: number }>>('/search', { q, limit }, signal)
}

export function getFilters(signal?: AbortSignal) {
  return apiGet<DataEnvelope<Filters>>('/filters', {}, signal)
}
