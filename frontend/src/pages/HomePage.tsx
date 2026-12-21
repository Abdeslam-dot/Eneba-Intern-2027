import { HeroCarousel } from '../components/home/HeroCarousel'
import { ProductRow } from '../components/home/ProductRow'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useApi } from '../hooks/useApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { getHomepageLayout } from '../services/homepage'
import type { HomepageSection } from '../types/api'

/** Where each block's "See all" link goes. */
const SEE_ALL: Record<Exclude<HomepageSection['key'], 'hero'>, string> = {
  best_sellers: '/store?sort=popular',
  deals: '/store?sort=price_asc&in_stock=1',
  new_arrivals: '/store?sort=newest',
}

/**
 * The homepage renders whatever blocks the backend lists, in that order. No product data is
 * hardcoded here: each block component fetches its own endpoint.
 */
export function HomePage() {
  usePageTitle(null)
  const layout = useApi('homepage-layout', (signal) => getHomepageLayout(signal))

  if (layout.error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <ErrorMessage error={layout.error} onRetry={layout.reload} title="Could not load the homepage" />
      </div>
    )
  }
  if (!layout.data) return <LoadingIndicator label="Loading the store… (the demo server may need a moment to wake up)" />

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6">
      <h1 className="sr-only">Keyrift – compare sellers for game keys, gift cards and subscriptions</h1>
      {layout.data.data.map((section) =>
        section.key === 'hero' ? (
          <HeroCarousel key={section.key} endpoint={section.endpoint} />
        ) : (
          <ProductRow key={section.key} title={section.title} endpoint={section.endpoint} seeAllUrl={SEE_ALL[section.key]} />
        ),
      )}
    </div>
  )
}
