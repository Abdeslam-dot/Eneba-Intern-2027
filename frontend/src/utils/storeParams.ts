import type { ProductQuery } from '../services/catalog'
import type { SortOption } from '../types/api'

/**
 * The store's filters live in the URL (?platform=steam&sort=price_asc&page=2), not in React
 * state. That makes filtered pages shareable and bookmarkable, and the Back button works.
 * These helpers convert between URLSearchParams and the API query.
 */

const SORTS: SortOption[] = ['popular', 'price_asc', 'price_desc', 'newest', 'title', 'relevance']

export const LIST_KEYS = ['platform', 'region', 'category'] as const
export type ListKey = (typeof LIST_KEYS)[number]

export function readList(params: URLSearchParams, key: string): string[] {
  return (params.get(key) ?? '').split(',').map((v) => v.trim()).filter(Boolean)
}

export function toProductQuery(params: URLSearchParams): ProductQuery {
  const sort = params.get('sort') as SortOption | null
  const page = Number(params.get('page'))

  return {
    q: params.get('q')?.trim() || undefined,
    platform: readList(params, 'platform'),
    region: readList(params, 'region'),
    category: readList(params, 'category'),
    min_price: params.get('min_price') || undefined,
    max_price: params.get('max_price') || undefined,
    in_stock: params.get('in_stock') === '1',
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: Number.isInteger(page) && page > 1 ? page : undefined,
    per_page: 24,
  }
}

/** Returns new params with one value added to / removed from a list filter. Resets to page 1. */
export function toggleListValue(params: URLSearchParams, key: ListKey, value: string): URLSearchParams {
  const next = new URLSearchParams(params)
  const values = readList(params, key)
  const updated = values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
  if (updated.length > 0) next.set(key, updated.join(','))
  else next.delete(key)
  next.delete('page')
  return next
}

/** Set (or remove, when empty) a single param. Any filter change goes back to page 1. */
export function setParam(params: URLSearchParams, key: string, value: string | null, resetPage = true): URLSearchParams {
  const next = new URLSearchParams(params)
  if (value === null || value === '') next.delete(key)
  else next.set(key, value)
  if (resetPage && key !== 'page') next.delete('page')
  return next
}

/** Number of active filters (for the "Filters (3)" mobile button and "Clear all"). */
export function countActiveFilters(params: URLSearchParams): number {
  return (
    LIST_KEYS.reduce((sum, key) => sum + readList(params, key).length, 0) +
    (params.get('min_price') ? 1 : 0) +
    (params.get('max_price') ? 1 : 0) +
    (params.get('in_stock') === '1' ? 1 : 0)
  )
}

/** Keep only the search text and sort when clearing filters. */
export function clearFilters(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams()
  for (const key of ['q', 'sort']) {
    const value = params.get(key)
    if (value) next.set(key, value)
  }
  return next
}
