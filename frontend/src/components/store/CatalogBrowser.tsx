import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useApi } from '../../hooks/useApi'
import { getFilters, getProducts } from '../../services/catalog'
import type { SortOption } from '../../types/api'
import { pluralize } from '../../utils/format'
import { countActiveFilters, clearFilters, setParam, toProductQuery } from '../../utils/storeParams'
import { ProductGrid } from '../product/ProductGrid'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'
import { LoadingIndicator } from '../ui/LoadingIndicator'
import { FilterSidebar } from './FilterSidebar'
import { Pagination } from './Pagination'
import { SortControl } from './SortControl'

/**
 * Filterable, sortable, paginated product listing. Used by both the Store page and the
 * Search results page (the only difference is the "q" parameter and the heading).
 * All filtering/sorting happens on the backend; this component only edits the URL.
 */
export function CatalogBrowser({ heading }: { heading: string }) {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const query = toProductQuery(params)
  const products = useApi(`products?${params.toString()}`, (signal) => getProducts(query, signal))
  const filters = useApi('filters', (signal) => getFilters(signal))

  // While new results load, keep showing the previous ones (dimmed) instead of a skeleton.
  const visible = products.data ?? products.previousData
  const hasSearch = Boolean(query.q)
  const sortOptions: SortOption[] = hasSearch ? ['relevance', ...(filters.data?.data.sorts ?? [])] : (filters.data?.data.sorts ?? ['popular'])
  const sort = query.sort ?? (hasSearch ? 'relevance' : 'popular')
  const activeFilters = countActiveFilters(params)

  // Filter changes only edit the URL; the product request follows from the new URL. On mobile
  // the filter panel stays open so several filters can be picked in a row.
  const update = (next: URLSearchParams) => setParams(next)

  const changePage = (page: number) => {
    setParams(setParam(params, 'page', page > 1 ? String(page) : null, false))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const sidebar = filters.error ? (
    <ErrorMessage error={filters.error} onRetry={filters.reload} title="Could not load filters" />
  ) : filters.data ? (
    <FilterSidebar filters={filters.data.data} params={params} onChange={update} />
  ) : (
    <LoadingIndicator label="Loading filters…" />
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{heading}</h1>
          <p className="mt-1 text-sm text-muted" aria-live="polite">
            {visible ? pluralize(visible.meta.total, 'product') : 'Loading products…'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="lg:hidden" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen}>
            Filters{activeFilters > 0 ? ` (${activeFilters})` : ''}
          </Button>
          <SortControl value={sort} options={sortOptions} onChange={(value) => update(setParam(params, 'sort', value))} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className={`${filtersOpen ? 'block' : 'hidden'} bg-surface p-4 lg:block lg:self-start`} aria-label="Product filters">
          {sidebar}
        </aside>

        <section aria-label="Products" className="space-y-8">
          <ProductGrid
            products={visible?.data ?? null}
            loading={products.loading}
            error={products.error}
            onRetry={products.reload}
            emptyTitle={hasSearch ? `No results for “${query.q}”` : 'No products match these filters'}
            emptyContent={
              activeFilters > 0 ? (
                <Button variant="outline" className="mt-2" onClick={() => update(clearFilters(params))}>
                  Clear filters
                </Button>
              ) : hasSearch ? (
                'Check the spelling or try a shorter name.'
              ) : null
            }
          />
          {visible && !products.error && (
            <Pagination page={visible.meta.current_page} lastPage={visible.meta.last_page} onChange={changePage} />
          )}
        </section>
      </div>
    </div>
  )
}
