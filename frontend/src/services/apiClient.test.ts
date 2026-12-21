import { describe, expect, it, vi } from 'vitest'
import { mockApi } from '../test/fixtures'
import { apiRequest, ApiError, getAuthToken, setAuthToken, setUnauthorizedHandler } from './apiClient'

describe('apiClient', () => {
  it('sends the Bearer token and JSON body', async () => {
    const api = mockApi({ 'POST /cart/items': { status: 201, body: { data: {} } } })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    setAuthToken('abc')

    await apiRequest('POST', '/cart/items', { body: { offer_id: 3 } })

    expect(api.requests[0].headers.Authorization).toBe('Bearer abc')
    expect(api.requests[0].headers['Content-Type']).toBe('application/json')
    expect(api.requests[0].body).toEqual({ offer_id: 3 })
  })

  it('remembers the token across reloads (localStorage)', () => {
    setAuthToken('persist-me')
    expect(localStorage.getItem('keyrift.token')).toBe('persist-me')
    setAuthToken(null)
    expect(localStorage.getItem('keyrift.token')).toBeNull()
    expect(getAuthToken()).toBeNull()
  })

  it('turns Laravel validation errors into field errors', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/login': { status: 422, body: { message: 'Invalid.', errors: { email: ['Bad credentials.'] } } } }).fetchMock))

    const error = await apiRequest('POST', '/login', { body: {} }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(422)
    expect((error as ApiError).field('email')).toBe('Bad credentials.')
  })

  it('reports an expired token (401) so the app can sign out', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/cart': { status: 401, body: { message: 'Unauthenticated.' } } }).fetchMock))
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    setAuthToken('expired')

    await expect(apiRequest('GET', '/cart')).rejects.toThrow('Unauthenticated.')
    expect(handler).toHaveBeenCalledOnce()
    setUnauthorizedHandler(null)
  })

  it('explains network failures in plain words', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))

    await expect(apiRequest('GET', '/products')).rejects.toThrow('Cannot reach the server')
  })

  it('hides raw server error text behind a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/products': { status: 500, body: { message: 'SQLSTATE[HY000] connection refused' } } }).fetchMock))

    await expect(apiRequest('GET', '/products')).rejects.toThrow('Something went wrong on our side')
  })
})
