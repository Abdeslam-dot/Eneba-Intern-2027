import type { Offer, ProductCard, ProductDetails } from '../types/api'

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

/** Replace global fetch with a fake API: route -> JSON body (or status + body). */
export function mockApi(routes: Record<string, unknown | { status: number; body: unknown }>) {
  const calls: string[] = []
  const fetchMock = async (input: string | URL | Request) => {
    const url = new URL(String(input))
    const path = url.pathname.replace(/^\/api/, '')
    calls.push(`${path}${url.search}`)
    const route = Object.keys(routes).find((key) => key === path || (key.endsWith('*') && path.startsWith(key.slice(0, -1))))
    if (!route) return new Response(JSON.stringify({ message: 'Resource not found.' }), { status: 404 })
    const value = routes[route] as { status?: number; body?: unknown }
    const isCustom = typeof value === 'object' && value !== null && 'status' in value && 'body' in value
    return new Response(JSON.stringify(isCustom ? value.body : value), { status: isCustom ? value.status : 200 })
  }
  return { fetchMock, calls }
}
