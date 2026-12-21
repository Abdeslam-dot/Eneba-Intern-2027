import { Link, useParams } from 'react-router'
import { OfferCard } from '../components/product/OfferCard'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { PriceDisplay } from '../components/ui/PriceDisplay'
import { RegionLabel } from '../components/ui/RegionLabel'
import { useApi } from '../hooks/useApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { ApiError } from '../services/apiClient'
import { getOffers, getProduct } from '../services/catalog'

/** Product details + every seller's offer, so the customer can compare and choose. */
export function ProductPage() {
  const { slug = '' } = useParams()
  // Two independent requests, started in parallel.
  const product = useApi(`product:${slug}`, (signal) => getProduct(slug, signal))
  const offers = useApi(`offers:${slug}`, (signal) => getOffers(slug, signal))
  const details = product.data?.data
  usePageTitle(details ? `${details.title} – ${details.platform.name} ${details.region.name}` : null)

  if (product.error instanceof ApiError && product.error.status === 404) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState title="Product not found" action={<ButtonLink to="/store">Browse the store</ButtonLink>}>
          It may have been removed, or the link is wrong.
        </EmptyState>
      </div>
    )
  }
  if (product.error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <ErrorMessage error={product.error} onRetry={product.reload} />
      </div>
    )
  }
  if (!details) return <LoadingIndicator label="Loading product…" />

  const offerList = offers.data?.data ?? []
  const bestOfferId = offerList.find((o) => o.in_stock)?.id // backend sorts: in stock first, cheapest first

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <Link to="/store" className="hover:text-white">Store</Link>
        <span className="mx-2">/</span>
        <Link to={`/store?category=${details.category.slug}`} className="hover:text-white">{details.category.name}</Link>
        <span className="mx-2">/</span>
        <span className="text-white">{details.title}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-[minmax(0,300px)_1fr]">
        <div className="mx-auto w-full max-w-[300px]">
          {details.image_url && <img src={details.image_url} alt={`${details.title} cover`} className="w-full" />}
        </div>

        <div>
          <h1 className="text-3xl leading-tight font-extrabold tracking-tight sm:text-4xl">{details.title}</h1>
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div>
              <dt className="text-xs text-faint">Platform</dt>
              <dd className="font-bold">{details.platform.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Region</dt>
              <dd><RegionLabel region={details.region} /></dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Category</dt>
              <dd className="font-bold">{details.category.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-faint">Delivery</dt>
              <dd className="font-bold">Instant digital key</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-end gap-6 bg-surface p-5">
            <PriceDisplay price={details.price} showFrom size="lg" />
            <p className="text-sm text-muted">
              {details.in_stock
                ? `${details.offers_count} ${details.offers_count === 1 ? 'seller' : 'sellers'} in stock. Compare offers below.`
                : 'Currently sold out at every seller.'}
            </p>
          </div>

          <section className="mt-10" aria-labelledby="offers-title">
            <h2 id="offers-title" className="mb-4 text-2xl font-extrabold">Compare offers</h2>
            {offers.error ? (
              <ErrorMessage error={offers.error} onRetry={offers.reload} title="Could not load offers" />
            ) : !offers.data ? (
              <LoadingIndicator label="Loading offers…" />
            ) : offerList.length === 0 ? (
              <EmptyState title="No offers right now">Check back later.</EmptyState>
            ) : (
              <ul className="space-y-3">
                {offerList.map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    isBestPrice={offer.id === bestOfferId}
                    addToCartHint="Sign-in and cart are added in the next development phase"
                  />
                ))}
              </ul>
            )}
          </section>

          <section className="mt-10" aria-labelledby="about-title">
            <h2 id="about-title" className="mb-3 text-2xl font-extrabold">About this product</h2>
            <p className="max-w-2xl leading-relaxed text-muted">{details.description}</p>
          </section>
        </div>
      </div>
    </div>
  )
}
