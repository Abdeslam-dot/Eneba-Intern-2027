import { Link } from 'react-router'
import type { ProductCard as ProductCardData } from '../../types/api'
import { PriceDisplay } from '../ui/PriceDisplay'
import { RegionLabel } from '../ui/RegionLabel'

/** Store tile: cover, platform strip, title, region and "From" price. The whole card is one link. */
export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link
      to={`/product/${product.slug}`}
      className="group flex h-full flex-col bg-surface transition-transform hover:-translate-y-1 hover:bg-surface-raised"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-page-deep">
        {product.image_url && (
          <img
            src={product.image_url}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {product.price.discount_percent && (
          <span className="absolute top-2 left-2 bg-deal px-2 py-0.5 text-xs font-extrabold text-cta-ink">
            -{product.price.discount_percent}%
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-1.5 text-center text-xs font-semibold backdrop-blur-sm">
          {product.platform.name}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-bold">{product.title}</h3>
        <RegionLabel region={product.region} />
        <div className="mt-auto pt-2">
          <PriceDisplay price={product.price} showFrom />
          {product.in_stock && product.offers_count > 1 && (
            <p className="mt-0.5 text-xs text-faint">{product.offers_count} sellers</p>
          )}
        </div>
      </div>
    </Link>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col bg-surface" aria-hidden="true">
      <div className="aspect-[3/4] bg-white/5" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-4/5 bg-white/10" />
        <div className="h-3 w-1/3 bg-white/10" />
        <div className="h-6 w-1/2 bg-white/10" />
      </div>
    </div>
  )
}
