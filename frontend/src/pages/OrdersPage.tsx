import { Link, useSearchParams } from 'react-router'
import { OrderStatusBadge } from '../components/order/OrderStatusBadge'
import { Pagination } from '../components/store/Pagination'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useApi } from '../hooks/useApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { getOrders } from '../services/orders'
import { formatDate, formatPrice, pluralize } from '../utils/format'

export function OrdersPage() {
  usePageTitle('My orders')
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const { data, error, reload } = useApi(`orders:${page}`, (signal) => getOrders(page, signal))

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">My orders</h1>

      <div className="mt-6">
        {error ? (
          <ErrorMessage error={error} onRetry={reload} title="Could not load your orders" />
        ) : !data ? (
          <LoadingIndicator label="Loading your orders…" />
        ) : data.data.length === 0 ? (
          <EmptyState title="No orders yet" action={<ButtonLink to="/store">Start shopping</ButtonLink>}>
            When you buy something, your order and its keys appear here.
          </EmptyState>
        ) : (
          <div className="space-y-6">
            <ul className="space-y-3">
              {data.data.map((order) => (
                <li key={order.id}>
                  <Link to={`/orders/${order.id}`} className="flex flex-wrap items-center gap-4 bg-surface p-4 hover:bg-surface-raised">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-bold">
                        Order #{order.id} <OrderStatusBadge status={order.status} />
                      </p>
                      <p className="truncate text-sm text-muted">{order.titles.join(', ')}</p>
                      <p className="text-xs text-faint">
                        {formatDate(order.created_at)} · {pluralize(order.items_count, 'key')}
                      </p>
                    </div>
                    <p className="text-lg font-extrabold">{formatPrice(order.total, order.currency)}</p>
                    <span aria-hidden="true" className="text-muted">›</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.meta.current_page} lastPage={data.meta.last_page} onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})} />
          </div>
        )}
      </div>
    </div>
  )
}
