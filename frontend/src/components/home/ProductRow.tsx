import { Link } from 'react-router'
import { useApi } from '../../hooks/useApi'
import { getProductBlock } from '../../services/homepage'
import { ProductCard, ProductCardSkeleton } from '../product/ProductCard'
import { ErrorMessage } from '../ui/ErrorMessage'

interface ProductRowProps {
  title: string
  endpoint: string
  seeAllUrl: string
}

/**
 * A homepage block of products (best sellers, deals, new arrivals). Each row fetches its own
 * endpoint, so one failing block shows its own error and the rest of the page still works.
 */
export function ProductRow({ title, endpoint, seeAllUrl }: ProductRowProps) {
  const { data, error, reload } = useApi(endpoint, (signal) => getProductBlock(endpoint, signal))
  const products = data?.data

  if (products && products.length === 0) return null // nothing to show: hide the block

  return (
    <section aria-labelledby={`${endpoint}-title`}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h2 id={`${endpoint}-title`} className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <Link to={seeAllUrl} className="shrink-0 text-sm font-bold text-cta hover:underline">
          See all ›
        </Link>
      </div>

      {error ? (
        <ErrorMessage error={error} onRetry={reload} title={`Could not load ${title.toLowerCase()}`} />
      ) : (
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
          {(products ?? Array.from({ length: 6 }, () => null)).map((product, i) => (
            <li key={product?.id ?? `skeleton-${i}`} className="w-40 shrink-0 snap-start sm:w-48">
              {product ? <ProductCard product={product} /> : <ProductCardSkeleton />}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
