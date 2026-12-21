/**
 * TypeScript mirror of the backend JSON contract (docs/API.md).
 * If the API changes, update this file first: the compiler then shows every place to fix.
 */

/** Money is always a decimal string with 2 decimals ("34.79"), never a JS number. */
export type Money = string

export interface Price {
  amount: Money | null
  original_amount: Money | null
  discount_percent: number | null
  currency: string
}

export interface PlatformRef {
  name: string
  slug: string
}

export interface RegionRef {
  name: string
  code: string
}

export interface CategoryRef {
  name: string
  slug: string
}

export interface ProductCard {
  id: number
  slug: string
  title: string
  image_url: string | null
  platform: PlatformRef
  region: RegionRef
  category: CategoryRef
  price: Price
  offers_count: number
  in_stock: boolean
}

export interface ProductDetails extends ProductCard {
  description: string
}

export interface Offer {
  id: number
  seller: { name: string; slug: string; rating: string }
  price: Price
  stock: number
  in_stock: boolean
}

export interface Banner {
  id: number
  title: string
  subtitle: string | null
  image_url: string
  cta: { label: string; url: string }
}

export interface HomepageSection {
  key: 'hero' | 'best_sellers' | 'deals' | 'new_arrivals'
  title: string
  endpoint: string
}

export type SortOption = 'popular' | 'price_asc' | 'price_desc' | 'newest' | 'title' | 'relevance'

export interface FilterOption {
  name: string
  products_count: number
}

export interface Filters {
  platforms: (FilterOption & { slug: string })[]
  regions: (FilterOption & { code: string })[]
  categories: (FilterOption & { slug: string })[]
  price: { min: Money | null; max: Money | null; currency: string }
  sorts: SortOption[]
}

/** Laravel's paginated resource collection. */
export interface Paginated<T> {
  data: T[]
  links: { first: string | null; last: string | null; prev: string | null; next: string | null }
  meta: { current_page: number; last_page: number; per_page: number; total: number; from: number | null; to: number | null }
}

/** Envelope used by single resources and simple lists. */
export interface DataEnvelope<T, M = undefined> {
  data: T
  meta?: M
}

// ---- Phase 4: authentication and cart --------------------------------------------------

export interface User {
  id: number
  name: string
  email: string
}

export interface AuthPayload {
  user: User
  token: string
}

/** Why a cart line cannot be bought as-is (null = fine). */
export type CartIssue = 'inactive' | 'sold_out' | 'low_stock' | null

export interface CartLine {
  id: number
  quantity: number
  product: { slug: string; title: string; image_url: string | null; platform: PlatformRef; region: RegionRef }
  offer: { id: number; seller: { name: string; slug: string }; unit_price: Money; currency: string }
  stock: number
  max_quantity: number
  line_total: Money
  issue: CartIssue
}

export interface Cart {
  items: CartLine[]
  summary: { items_count: number; subtotal: Money; currency: string; can_checkout: boolean }
}
