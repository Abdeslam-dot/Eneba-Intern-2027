import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { CartLineItem } from '../components/cart/CartLineItem'
import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useCart } from '../hooks/useCart'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatPrice, pluralize } from '../utils/format'

export function CartPage() {
  usePageTitle('Your cart')
  const { cart, loading, error, refresh, reload, updateQuantity, removeItem } = useCart()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice

  // The cart may have changed elsewhere (another tab or device): show the server's version.
  useEffect(() => {
    void reload()
  }, [reload])

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <ErrorMessage error={error} onRetry={refresh} title="Could not load your cart" />
      </div>
    )
  }
  if (loading || !cart) return <LoadingIndicator label="Loading your cart…" />

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Your cart</h1>
      {notice && (
        <p role="status" className="mt-4 border border-deal/50 bg-deal/10 px-4 py-2 text-sm font-semibold">
          {notice}
        </p>
      )}

      {cart.items.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Your cart is empty" action={<ButtonLink to="/store">Browse the store</ButtonLink>}>
            Find a game, gift card or subscription and compare sellers to get the best price.
          </EmptyState>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <ul className="space-y-3" aria-label="Cart items">
            {cart.items.map((line) => (
              <CartLineItem
                key={line.id}
                line={line}
                onQuantityChange={(quantity) => updateQuantity(line.id, quantity)}
                onRemove={() => removeItem(line.id)}
              />
            ))}
          </ul>

          <aside className="h-fit space-y-4 bg-surface p-5" aria-label="Order summary">
            <h2 className="text-lg font-extrabold">Order summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Items</dt>
                <dd>{pluralize(cart.summary.items_count, 'key')}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-extrabold">
                <dt>Total</dt>
                <dd>{formatPrice(cart.summary.subtotal, cart.summary.currency)}</dd>
              </div>
            </dl>
            {cart.summary.can_checkout ? (
              <ButtonLink to="/checkout" className="w-full">
                Go to checkout
              </ButtonLink>
            ) : (
              <p className="text-xs text-danger">Fix the items marked above to continue to checkout.</p>
            )}
            <p className="text-xs text-faint">Prices are confirmed by the server again at checkout.</p>
          </aside>
        </div>
      )}
    </div>
  )
}
