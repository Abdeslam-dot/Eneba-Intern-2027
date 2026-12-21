import type { Price } from '../../types/api'
import { formatPrice } from '../../utils/format'

interface PriceDisplayProps {
  price: Price
  /** Show the small "From" label (product lists show the cheapest of several offers). */
  showFrom?: boolean
  size?: 'md' | 'lg'
}

/** Price with optional crossed-out original price and discount, or "Sold out". */
export function PriceDisplay({ price, showFrom = false, size = 'md' }: PriceDisplayProps) {
  if (price.amount === null) {
    return <p className="text-sm font-bold text-faint">Sold out</p>
  }

  return (
    <div>
      {(showFrom || price.original_amount) && (
        <p className="flex items-center gap-1.5 text-xs text-faint">
          {showFrom && <span>From</span>}
          {price.original_amount && (
            <>
              <s aria-label={`Original price ${formatPrice(price.original_amount, price.currency)}`}>
                {formatPrice(price.original_amount, price.currency)}
              </s>
              <span className="font-extrabold text-deal">-{price.discount_percent}%</span>
            </>
          )}
        </p>
      )}
      <p className={`font-extrabold tracking-tight ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>
        {formatPrice(price.amount, price.currency)}
      </p>
    </div>
  )
}
