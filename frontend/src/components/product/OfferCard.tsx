import type { Offer } from '../../types/api'
import { Button } from '../ui/Button'
import { PriceDisplay } from '../ui/PriceDisplay'

interface OfferCardProps {
  offer: Offer
  isBestPrice: boolean
  onAddToCart?: (offer: Offer) => void
  adding?: boolean
}

/** One seller's offer on the product page. */
export function OfferCard({ offer, isBestPrice, onAddToCart, adding = false }: OfferCardProps) {
  const rating = Number(offer.seller.rating)

  return (
    <li
      className={`flex flex-wrap items-center gap-4 border bg-surface p-4 sm:flex-nowrap ${
        isBestPrice ? 'border-cta' : 'border-transparent'
      } ${offer.in_stock ? '' : 'opacity-60'}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold">{offer.seller.name}</p>
          {isBestPrice && <span className="bg-cta px-2 py-0.5 text-[11px] font-extrabold text-cta-ink uppercase">Best price</span>}
        </div>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <svg viewBox="0 0 20 20" className="size-3.5 text-cta" fill="currentColor" aria-hidden="true">
            <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
          </svg>
          <span>
            {rating.toFixed(2)} <span className="sr-only">out of 5</span> seller rating
          </span>
        </p>
        <p className={`mt-1 text-xs font-semibold ${offer.in_stock ? 'text-deal' : 'text-danger'}`}>
          {offer.in_stock ? (offer.stock <= 3 ? `Only ${offer.stock} left` : 'In stock · instant delivery') : 'Sold out'}
        </p>
      </div>

      <PriceDisplay price={offer.price} />

      <Button
        className="w-full sm:w-auto"
        disabled={!offer.in_stock || !onAddToCart || adding}
        onClick={() => onAddToCart?.(offer)}
        aria-label={`Add to cart – ${offer.seller.name} offer`} // visible text first (WCAG 2.5.3)
      >
        {adding ? 'Adding…' : 'Add to cart'}
      </Button>
    </li>
  )
}
