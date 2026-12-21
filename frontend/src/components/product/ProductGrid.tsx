import type { ReactNode } from 'react'
import type { ProductCard as ProductCardData } from '../../types/api'
import { EmptyState } from '../ui/EmptyState'
import { ErrorMessage } from '../ui/ErrorMessage'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

interface ProductGridProps {
  products: ProductCardData[] | null
  loading: boolean
  error: Error | null
  onRetry?: () => void
  emptyTitle?: string
  emptyContent?: ReactNode
  skeletonCount?: number
  /** "compact" fits more columns (store with sidebar), "wide" for full-width rows. */
  columns?: 'compact' | 'wide'
}

/**
 * Handles the four states every list has: loading, error, empty, and data.
 * While reloading (e.g. a new filter), the old results stay visible but dimmed.
 */
export function ProductGrid({
  products,
  loading,
  error,
  onRetry,
  emptyTitle = 'No products found',
  emptyContent,
  skeletonCount = 8,
  columns = 'compact',
}: ProductGridProps) {
  const grid =
    columns === 'wide'
      ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
      : 'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4'

  if (error) return <ErrorMessage error={error} onRetry={onRetry} title="Could not load products" />

  if (!products) {
    return (
      <div className={grid} aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (products.length === 0 && !loading) return <EmptyState title={emptyTitle}>{emptyContent}</EmptyState>

  return (
    <ul className={`${grid} transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
