import { useState } from 'react'
import { Link } from 'react-router'
import type { CartLine } from '../../types/api'
import { formatPrice } from '../../utils/format'
import { RegionLabel } from '../ui/RegionLabel'

const ISSUE_TEXT: Record<NonNullable<CartLine['issue']>, string> = {
  inactive: 'The seller removed this offer. Please remove it from your cart.',
  sold_out: 'Sold out. Please remove it or choose another seller.',
  low_stock: 'Not enough keys left for this quantity. Lower the quantity to continue.',
}

interface CartLineItemProps {
  line: CartLine
  onQuantityChange: (quantity: number) => Promise<unknown>
  onRemove: () => Promise<unknown>
}

/** One cart line: product, seller, quantity selector, line total and remove button. */
export function CartLineItem({ line, onQuantityChange, onRemove }: CartLineItemProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Offer quantities up to what is in stock (but always include the current quantity).
  const maxOption = Math.max(line.max_quantity, line.quantity, 1)
  const options = Array.from({ length: maxOption }, (_, i) => i + 1)

  return (
    <li className={`flex gap-4 bg-surface p-4 ${busy ? 'opacity-60' : ''}`} aria-busy={busy}>
      {/* Decorative duplicate of the title link: hidden from screen readers and keyboard. */}
      <Link to={`/product/${line.product.slug}`} className="shrink-0" aria-hidden="true" tabIndex={-1}>
        {line.product.image_url && <img src={line.product.image_url} alt="" className="h-28 w-21 object-cover" />}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link to={`/product/${line.product.slug}`} className="font-bold hover:underline">
          {line.product.title}
        </Link>
        <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span>{line.product.platform.name}</span>
          <span aria-hidden="true">·</span>
          <RegionLabel region={line.product.region} />
          <span aria-hidden="true">·</span>
          <span>Sold by {line.offer.seller.name}</span>
        </p>
        <p className="text-xs text-faint">{formatPrice(line.offer.unit_price)} each</p>

        {line.issue && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {ISSUE_TEXT[line.issue]}
          </p>
        )}
        {error && (
          <p role="alert" className="text-xs font-semibold text-danger">
            {error}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-4 pt-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">Qty</span>
            <select
              value={line.quantity}
              disabled={busy || line.issue === 'inactive' || line.issue === 'sold_out'}
              onChange={(event) => run(() => onQuantityChange(Number(event.target.value)))}
              className="border border-line bg-surface-raised px-2 py-1 text-sm"
              aria-label={`Quantity for ${line.product.title}`}
            >
              {options.map((n) => (
                <option key={n} value={n} disabled={n > line.max_quantity}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(onRemove)}
            className="text-sm font-bold text-muted hover:text-danger"
            aria-label={`Remove ${line.product.title} from cart`}
          >
            Remove
          </button>
        </div>
      </div>

      <p className={`text-lg font-extrabold ${line.issue ? 'text-faint line-through' : ''}`}>{formatPrice(line.line_total)}</p>
    </li>
  )
}
