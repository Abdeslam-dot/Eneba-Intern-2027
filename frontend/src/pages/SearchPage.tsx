import { useSearchParams } from 'react-router'
import { CatalogBrowser } from '../components/store/CatalogBrowser'
import { EmptyState } from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'

/** /search?q=... : same browser as the store, filtered by the search text. */
export function SearchPage() {
  const [params] = useSearchParams()
  const q = params.get('q')?.trim() ?? ''
  usePageTitle(q ? `Search: ${q}` : 'Search')

  if (!q) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState titleAs="h1" title="What are you looking for?">Type a game, gift card or subscription in the search bar above.</EmptyState>
      </div>
    )
  }

  return <CatalogBrowser heading={`Results for “${q}”`} />
}
