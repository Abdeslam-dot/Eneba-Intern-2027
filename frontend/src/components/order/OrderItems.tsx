import { Link } from 'react-router'
import type { Order } from '../../types/api'
import { formatPrice } from '../../utils/format'
import { KeyList } from './KeyList'

/** Lines of an order (prices as paid), with their keys when the order is paid. */
export function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="space-y-3">
      {order.items.map((item) => (
        <li key={item.id} className="flex flex-col gap-4 bg-surface p-4 sm:flex-row">
          {item.image_url && <img src={item.image_url} alt="" className="h-28 w-21 shrink-0 object-cover" />}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                {item.product_slug ? (
                  <Link to={`/product/${item.product_slug}`} className="font-bold hover:underline">
                    {item.product_title}
                  </Link>
                ) : (
                  <p className="font-bold">{item.product_title}</p>
                )}
                <p className="text-xs text-muted">
                  {item.platform_name} · {item.region_name} · Sold by {item.seller_name}
                </p>
                <p className="text-xs text-faint">
                  {item.quantity} × {formatPrice(item.unit_price, order.currency)}
                </p>
              </div>
              <p className="font-extrabold">{formatPrice(item.line_total, order.currency)}</p>
            </div>
            {order.status === 'paid' && <KeyList keys={item.keys} platform={item.platform_name} />}
          </div>
        </li>
      ))}
    </ul>
  )
}
