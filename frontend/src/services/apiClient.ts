/**
 * The only place that talks HTTP. Pages and hooks call the typed functions in services/*.ts.
 *
 * Authentication: after login the Sanctum token is kept here (and in localStorage, so a page
 * reload keeps you signed in) and sent as "Authorization: Bearer <token>" on every request.
 */

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api').replace(/\/$/, '')
const TOKEN_KEY = 'keyrift.token'

/** An HTTP error with the status code and Laravel's validation errors (422), if any. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>
  /** The full JSON body of the error response (e.g. the failed order on a 402). */
  readonly body: unknown

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}, body: unknown = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
    this.body = body
  }

  /** First error message for a field, e.g. error.field('email'). */
  field(name: string): string | undefined {
    return this.fieldErrors[name]?.[0]
  }
}

// ---- token storage ---------------------------------------------------------------------

let token: string | null = readStoredToken()
let onUnauthorized: (() => void) | null = null

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null // storage can be unavailable (private mode, blocked cookies)
  }
}

export function getAuthToken(): string | null {
  return token
}

export function setAuthToken(value: string | null): void {
  token = value
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore: the session then only lasts until the page is reloaded
  }
}

/** Called when the API answers 401 to a request that carried a token (expired or revoked). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

// ---- slow-request tracking (free hosting "cold start") --------------------------------
// The free backend host sleeps after inactivity and needs ~1 minute to wake up. Requests
// that take longer than SLOW_AFTER_MS are counted, so the UI can explain the wait.

const SLOW_AFTER_MS = 3000
let slowRequests = 0
const slowListeners = new Set<() => void>()

function setSlowRequests(count: number) {
  slowRequests = count
  slowListeners.forEach((listener) => listener())
}

/** For React's useSyncExternalStore: subscribe to changes of the slow-request count. */
export function subscribeToSlowRequests(listener: () => void): () => void {
  slowListeners.add(listener)
  return () => slowListeners.delete(listener)
}

export function getSlowRequestCount(): number {
  return slowRequests
}

// ---- requests --------------------------------------------------------------------------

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

interface RequestOptions {
  params?: Record<string, QueryValue>
  body?: unknown
  signal?: AbortSignal
}

export async function apiRequest<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, options: RequestOptions = {}): Promise<T> {
  // Backend-provided paths ("/api/homepage/deals") are accepted as well as "/products".
  const cleanPath = path.startsWith('/api/') ? path.slice(4) : path
  const query = toQueryString(options.params ?? {})
  const url = `${API_URL}${cleanPath}${query ? `?${query}` : ''}`

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const sentToken = token
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`

  let response: Response
  let countedAsSlow = false
  const slowTimer = setTimeout(() => {
    countedAsSlow = true
    setSlowRequests(slowRequests + 1)
  }, SLOW_AFTER_MS)
  try {
    response = await fetch(url, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    // Network failure, server down, or CORS refusal: fetch() rejects without a response.
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  } finally {
    clearTimeout(slowTimer)
    if (countedAsSlow) setSlowRequests(slowRequests - 1)
  }

  if (response.status === 204) return undefined as T
  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const payload = (body ?? {}) as { message?: string; errors?: Record<string, string[]> }
    if (response.status === 401 && sentToken) onUnauthorized?.()
    if (response.status === 429) throw new ApiError(429, 'Too many attempts. Please wait a minute and try again.')
    // Never show raw server error text (it can contain technical details) to customers.
    if (response.status >= 500) throw new ApiError(response.status, 'Something went wrong on our side. Please try again in a moment.')
    throw new ApiError(response.status, payload.message ?? `Request failed (${response.status}).`, payload.errors ?? {}, body)
  }

  return body as T
}

/** Shortcut for GET requests (used by the catalog services). */
export function apiGet<T>(path: string, params: Record<string, QueryValue> = {}, signal?: AbortSignal): Promise<T> {
  return apiRequest<T>('GET', path, { params, signal })
}
