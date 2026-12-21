import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button, ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { useCart } from '../hooks/useCart'
import { usePageTitle } from '../hooks/usePageTitle'
import { ApiError } from '../services/apiClient'
import { checkout } from '../services/orders'
import type { Order, SimulatedOutcome } from '../types/api'
import { formatPrice } from '../utils/format'

/**
 * Review the order and pay with the DEMO payment. The browser only says which outcome to
 * simulate; the server recalculates the total, locks and assigns the keys.
 */
export function CheckoutPage() {
  usePageTitle('Checkout')
  const { cart, loading, error, refresh, reload } = useCart()
  const navigate = useNavigate()
  const [outcome, setOutcome] = useState<SimulatedOutcome>('success')
  const [submitting, setSubmitting] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  // Never show (or pay for) a cart copy that may be out of date: re-read it from the server
  // every time checkout opens. Paying stays disabled until the fresh cart has arrived.
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    let active = true
    void reload().finally(() => {
      if (active) setSynced(true)
    })
    return () => {
      active = false
    }
  }, [reload])

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <ErrorMessage error={error} onRetry={refresh} />
      </div>
    )
  }
  if (loading || !synced || !cart) return <LoadingIndicator label="Loading your order…" />

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState title="Nothing to check out" action={<ButtonLink to="/store">Browse the store</ButtonLink>}>
          Your cart is empty.
        </EmptyState>
      </div>
    )
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return // never send two payments for one click
    setSubmitting(true)
    setProblem(null)
    try {
      const { data } = await checkout(outcome)
      refresh() // the server emptied the cart
      navigate(`/checkout/result/${data.id}`, { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        const failed = (err.body as { data?: Order } | null)?.data
        if (failed) {
          navigate(`/checkout/result/${failed.id}`, { replace: true })
          return
        }
      }
      // Refused (409 sold out / offer removed, 422 cart empty, ...): the server cart differs
      // from what is shown, so reload it and show the server's version.
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) refresh()
      setProblem((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Checkout</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
        <section aria-labelledby="review-title" className="bg-surface p-5">
          <h2 id="review-title" className="text-lg font-extrabold">Review your order</h2>
          <ul className="mt-4 divide-y divide-line">
            {cart.items.map((line) => (
              <li key={line.id} className="flex justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-bold">{line.product.title}</p>
                  <p className="text-xs text-muted">
                    {line.product.platform.name} · {line.product.region.name} · {line.offer.seller.name} · {line.quantity} ×{' '}
                    {formatPrice(line.offer.unit_price)}
                  </p>
                  {line.issue && <p className="text-xs font-semibold text-danger">Not available any more — update your cart.</p>}
                </div>
                <p className="font-bold">{formatPrice(line.line_total)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-extrabold">
            <span>Total</span>
            <span>{formatPrice(cart.summary.subtotal, cart.summary.currency)}</span>
          </p>
        </section>

        <form onSubmit={onSubmit} className="h-fit space-y-4 bg-surface p-5" aria-labelledby="payment-title">
          <h2 id="payment-title" className="text-lg font-extrabold">Payment</h2>
          <p className="border border-cta/60 bg-cta/10 px-3 py-2 text-xs font-semibold">
            DEMO PAYMENT: no real money is charged and no card details are needed. Choose the result to simulate.
          </p>

          <fieldset className="space-y-2">
            <legend className="sr-only">Simulated payment result</legend>
            {(
              [
                ['success', 'Simulate successful payment', 'Keys are delivered instantly.'],
                ['decline', 'Simulate declined payment', 'Nothing is charged; your cart is kept.'],
              ] as const
            ).map(([value, label, hint]) => (
              <label key={value} className={`flex cursor-pointer gap-3 border p-3 ${outcome === value ? 'border-cta' : 'border-line'}`}>
                <input type="radio" name="simulate" value={value} checked={outcome === value} onChange={() => setOutcome(value)} className="mt-1 accent-cta" />
                <span>
                  <span className="block text-sm font-bold">{label}</span>
                  <span className="block text-xs text-muted">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {problem && (
            <p role="alert" className="border border-danger/50 bg-danger/10 px-3 py-2 text-sm">
              {problem}
            </p>
          )}

          {cart.summary.can_checkout ? (
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Processing…' : `Pay ${formatPrice(cart.summary.subtotal)} (demo)`}
            </Button>
          ) : (
            <ButtonLink to="/cart" variant="outline" className="w-full">
              Fix my cart
            </ButtonLink>
          )}
        </form>
      </div>
    </div>
  )
}
