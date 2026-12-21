/**
 * The only place that talks HTTP. Pages and hooks call the typed functions in
 * services/*.ts, which call apiGet(). Phase 4 adds the Bearer token here.
 */

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api').replace(/\/$/, '')

/** An HTTP error with the status code and Laravel's validation errors (422), if any. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export type QueryValue = string | number | boolean | null | undefined | (string | number)[]

/** { platform: ['steam','xbox-live'], page: 2, q: '' } -> "platform=steam,xbox-live&page=2" (empty values dropped). */
export function toQueryString(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      if (value.length > 0) search.set(key, value.join(','))
    } else {
      search.set(key, String(value))
    }
  }
  return search.toString()
}

/**
 * GET a JSON endpoint. `path` is relative to the API root ("/products") or an absolute
 * "/api/..." path as returned by the backend (homepage block endpoints).
 */
export async function apiGet<T>(path: string, params: Record<string, QueryValue> = {}, signal?: AbortSignal): Promise<T> {
  const cleanPath = path.startsWith('/api/') ? path.slice(4) : path
  const query = toQueryString(params)
  const url = `${API_URL}${cleanPath}${query ? `?${query}` : ''}`

  let response: Response
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' }, signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    // Network failure, server down, or CORS refusal: fetch() rejects without a response.
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const payload = (body ?? {}) as { message?: string; errors?: Record<string, string[]> }
    throw new ApiError(response.status, payload.message ?? `Request failed (${response.status}).`, payload.errors ?? {})
  }

  return body as T
}
