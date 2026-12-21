import type { Cart, CartLine, Offer, ProductCard, ProductDetails } from '../types/api'

/** Test data builders: sensible defaults, override only what a test cares about. */
export function makeProduct(overrides: Partial<ProductCard> = {}): ProductCard {
  return {
    id: 1,
    slug: 'elden-ring-steam-global',
    title: 'Elden Ring',
    image_url: 'http://localhost:8000/covers/elden-ring-steam-global.svg',
    platform: { name: 'Steam', slug: 'steam' },
    region: { name: 'Global', code: 'GLOBAL' },
    category: { name: 'RPG', slug: 'rpg' },
    price: { amount: '34.79', original_amount: null, discount_percent: null, currency: 'EUR' },
    offers_count: 3,
    in_stock: true,
    ...overrides,
  }
}

export function makeDetails(overrides: Partial<ProductDetails> = {}): ProductDetails {
  return { ...makeProduct(), description: 'Open-world action RPG.', ...overrides }
}

export function makeOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    id: 1,
    seller: { name: 'PixelVault', slug: 'pixelvault', rating: '4.92' },
    price: { amount: '34.79', original_amount: null, discount_percent: null, currency: 'EUR' },
    stock: 5,
    in_stock: true,
    ...overrides,
  }
}

type Route = unknown | { status: number; body: unknown } | ((body: unknown) => unknown)

/**
 * A fake API for tests. Keys are "/path" (any method) or "METHOD /path"; a trailing * matches
 * a prefix. Values are a JSON body, { status, body }, or a function of the request body.
 * Unknown routes answer 404. `calls` records "METHOD /path?query" for assertions.
 */
export function mockApi(routes: Record<string, Route>) {
  const calls: string[] = []
  const requests: { method: string; path: string; body: unknown; headers: Record<string, string> }[] = []

  const matches = (key: string, method: string, path: string) => {
    const [keyMethod, keyPath] = key.includes(' ') ? key.split(' ') : [null, key]
    if (keyMethod && keyMethod !== method) return false
    return keyPath === path || (keyPath.endsWith('*') && path.startsWith(keyPath.slice(0, -1)))
  }

  const fetchMock = async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(String(input))
    const method = (init.method ?? 'GET').toUpperCase()
    const path = url.pathname.replace(/^\/api/, '')
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    calls.push(method === 'GET' ? `${path}${url.search}` : `${method} ${path}`)
    requests.push({ method, path, body, headers: (init.headers ?? {}) as Record<string, string> })

    const key = Object.keys(routes).find((k) => matches(k, method, path))
    if (!key) return new Response(JSON.stringify({ message: 'Resource not found.' }), { status: 404 })
    let value = routes[key]
    if (typeof value === 'function') value = (value as (b: unknown) => unknown)(body)
    const isCustom = typeof value === 'object' && value !== null && 'status' in value && 'body' in value
    const custom = value as { status: number; body: unknown }
    if (isCustom && custom.status === 204) return new Response(null, { status: 204 })
    return new Response(JSON.stringify(isCustom ? custom.body : value), { status: isCustom ? custom.status : 200 })
  }
  return { fetchMock, calls, requests }
}

export function makeCart(lines: Partial<CartLine>[] = []): Cart {
  const items: CartLine[] = lines.map((line, i) => ({
    id: i + 1,
    quantity: 1,
    product: { slug: 'elden-ring-steam-global', title: 'Elden Ring', image_url: null, platform: { name: 'Steam', slug: 'steam' }, region: { name: 'Global', code: 'GLOBAL' } },
    offer: { id: 10 + i, seller: { name: 'PixelVault', slug: 'pixelvault' }, unit_price: '34.79', currency: 'EUR' },
    stock: 5,
    max_quantity: 5,
    line_total: '34.79',
    issue: null,
    ...line,
  }))
  const buyable = items.filter((l) => !l.issue)
  return {
    items,
    summary: {
      items_count: items.reduce((n, l) => n + l.quantity, 0),
      subtotal: buyable.reduce((sum, l) => sum + Number(l.line_total), 0).toFixed(2),
      currency: 'EUR',
      can_checkout: items.length > 0 && buyable.length === items.length,
    },
  }
}

export const demoUser = { id: 1, name: 'Demo Customer', email: 'demo@eneba.test' }
