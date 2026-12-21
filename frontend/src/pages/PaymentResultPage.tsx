import { useParams } from 'react-router'
import { OrderItems } from '../components/order/OrderItems'
import { ButtonLink } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useApi } from '../hooks/useApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { getOrder } from '../services/orders'
import { formatPrice } from '../utils/format'

/** Shown right after checkout: success with the delivered keys, or the decline. */
export function PaymentResultPage() {
  const { orderId = '' } = useParams()
  const { data, error, reload } = useApi(`order:${orderId}`, (signal) => getOrder(orderId, signal))
  const order = data?.data
  usePageTitle(order?.status === 'paid' ? 'Payment successful' : order ? 'Payment declined' : 'Payment result')

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorMessage error={error} onRetry={reload} />
      </div>
    )
  }
  if (!order) return <LoadingIndicator label="Loading your order…" />

  const paid = order.status === 'paid'

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className={`border-l-4 p-6 ${paid ? 'border-deal bg-deal/10' : 'border-danger bg-danger/10'}`} role="status">
        <h1 className="text-3xl font-extrabold tracking-tight">{paid ? 'Payment successful' : 'Payment declined'}</h1>
        <p className="mt-2 text-sm text-muted">
          {paid
            ? `Order #${order.id} · ${formatPrice(order.total, order.currency)} (demo payment ${order.payment?.reference}). Your keys are ready below.`
            : `Order #${order.id} was not paid (simulated decline). No keys were sold and your cart was kept.`}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {paid ? (
            <>
              <ButtonLink to={`/orders/${order.id}`}>View order</ButtonLink>
              <ButtonLink to="/store" variant="outline">Continue shopping</ButtonLink>
            </>
          ) : (
            <>
              <ButtonLink to="/checkout">Try again</ButtonLink>
              <ButtonLink to="/cart" variant="outline">Back to cart</ButtonLink>
            </>
          )}
        </div>
      </div>

      <h2 className="mt-8 mb-4 text-xl font-extrabold">{paid ? 'Your keys' : 'Order items'}</h2>
      <OrderItems order={order} />
    </div>
  )
}
