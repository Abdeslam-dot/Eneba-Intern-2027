import { Link, useParams } from 'react-router'
import { OrderItems } from '../components/order/OrderItems'
import { OrderStatusBadge } from '../components/order/OrderStatusBadge'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useApi } from '../hooks/useApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { ApiError } from '../services/apiClient'
import { getOrder } from '../services/orders'
import { formatDate, formatPrice } from '../utils/format'

export function OrderDetailsPage() {
  const { orderId = '' } = useParams()
  const { data, error, reload } = useApi(`order:${orderId}`, (signal) => getOrder(orderId, signal))
  const order = data?.data
  usePageTitle(order ? `Order #${order.id}` : 'Order')

  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState titleAs="h1" title="Order not found" action={<ButtonLink to="/orders">Back to my orders</ButtonLink>} />
      </div>
    )
  }
  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorMessage error={error} onRetry={reload} />
      </div>
    )
  }
  if (!order) return <LoadingIndicator label="Loading order…" />

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link to="/orders" className="text-sm text-muted hover:text-white">‹ My orders</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Order #{order.id}</h1>
        <OrderStatusBadge status={order.status} />
      </div>

      <dl className="mt-4 grid gap-4 bg-surface p-5 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-faint">Placed</dt>
          <dd className="font-bold">{formatDate(order.created_at)}</dd>
        </div>
        <div>
          <dt className="text-xs text-faint">Total</dt>
          <dd className="font-bold">{formatPrice(order.total, order.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs text-faint">Payment</dt>
          <dd className="font-bold">{order.payment?.status === 'succeeded' ? 'Succeeded (demo)' : 'Declined (demo)'}</dd>
        </div>
        <div>
          <dt className="text-xs text-faint">Reference</dt>
          <dd className="font-mono text-xs break-all">{order.payment?.reference ?? '—'}</dd>
        </div>
      </dl>

      {order.status === 'failed' && (
        <p className="mt-4 text-sm text-muted">
          {order.payment?.failure_reason} No keys were sold for this order.
        </p>
      )}

      <h2 className="mt-8 mb-4 text-xl font-extrabold">{order.status === 'paid' ? 'Items and keys' : 'Items'}</h2>
      <OrderItems order={order} />
    </div>
  )
}
