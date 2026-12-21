import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import type { Order } from '../types/api'
import { demoUser, makeCart, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { CheckoutPage } from './CheckoutPage'
import { PaymentResultPage } from './PaymentResultPage'

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 42,
    status: 'paid',
    total: '34.79',
    currency: 'EUR',
    created_at: '2026-12-21T14:00:00+00:00',
    paid_at: '2026-12-21T14:00:00+00:00',
    payment: { provider: 'demo', status: 'succeeded', reference: 'DEMO-PAY-ABC', failure_reason: null },
    items: [
      {
        id: 1,
        product_title: 'Elden Ring',
        product_slug: 'elden-ring-steam-global',
        image_url: null,
        platform_name: 'Steam',
        region_name: 'Global',
        seller_name: 'PixelVault',
        unit_price: '34.79',
        quantity: 1,
        line_total: '34.79',
        keys: [{ id: 9, code: 'DEMO-AAAAA-BBBBB-CCCCC-DDDDD' }],
      },
    ],
    ...overrides,
  }
}

const routes = {
  '/checkout': <ProtectedRoute><CheckoutPage /></ProtectedRoute>,
  '/checkout/result/:orderId': <ProtectedRoute><PaymentResultPage /></ProtectedRoute>,
}

describe('Checkout', () => {
  it('pays with the demo payment, then shows the delivered key (masked until revealed)', async () => {
    const api = mockApi({
      '/user': { data: demoUser },
      'GET /cart': { data: makeCart([{}]) },
      'POST /checkout': { status: 201, body: { data: makeOrder() } },
      'GET /orders/42': { data: makeOrder() },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ signedIn: true, initialEntry: '/checkout', routes })

    expect(await screen.findByText(/DEMO PAYMENT: no real money/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Pay €34.79 (demo)' }))

    expect(await screen.findByRole('heading', { name: 'Payment successful' })).toBeInTheDocument()
    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ simulate: 'success' }) // no prices sent
    expect(screen.getByLabelText('Hidden activation key')).toHaveTextContent('DEMO-•••••-•••••-•••••-DDDDD')

    await userEvent.click(screen.getByRole('button', { name: 'Reveal' }))
    expect(screen.getByLabelText('Activation key')).toHaveTextContent('DEMO-AAAAA-BBBBB-CCCCC-DDDDD')
  })

  it('shows the decline result with a retry when the demo payment is declined', async () => {
    const failed = makeOrder({
      status: 'failed',
      paid_at: null,
      payment: { provider: 'demo', status: 'failed', reference: 'DEMO-PAY-X', failure_reason: 'Payment declined (simulated).' },
      items: [{ ...makeOrder().items[0], keys: [] }],
    })
    const api = mockApi({
      '/user': { data: demoUser },
      'GET /cart': { data: makeCart([{}]) },
      'POST /checkout': { status: 402, body: { message: 'Payment declined (demo).', data: failed } },
      'GET /orders/42': { data: failed },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ signedIn: true, initialEntry: '/checkout', routes })

    await userEvent.click(await screen.findByLabelText(/Simulate declined payment/))
    await userEvent.click(screen.getByRole('button', { name: /Pay/ }))

    expect(await screen.findByRole('heading', { name: 'Payment declined' })).toBeInTheDocument()
    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ simulate: 'decline' })
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/checkout')
    expect(screen.queryByLabelText(/activation key/i)).not.toBeInTheDocument()
  })

  it('explains a sold-out conflict and stays on checkout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        mockApi({
          '/user': { data: demoUser },
          'GET /cart': { data: makeCart([{}]) },
          'POST /checkout': { status: 409, body: { message: '“Elden Ring” just sold out. Please update your cart.' } },
        }).fetchMock,
      ),
    )
    renderApp({ signedIn: true, initialEntry: '/checkout', routes })

    await userEvent.click(await screen.findByRole('button', { name: /Pay/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('just sold out')
    expect(screen.getByRole('heading', { name: 'Checkout' })).toBeInTheDocument()
  })

  it('does not offer payment for an empty cart', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { data: demoUser }, 'GET /cart': { data: makeCart() } }).fetchMock))
    renderApp({ signedIn: true, initialEntry: '/checkout', routes })

    expect(await screen.findByText('Nothing to check out')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pay/ })).not.toBeInTheDocument()
  })

  // Production bug: the page kept an old copy of the cart (Elden Ring) after the server cart
  // had been emptied elsewhere, so checkout showed an item and the payment then failed.
  it('re-reads the cart from the server when checkout opens instead of trusting an old copy', async () => {
    let serverCart = makeCart([{}]) // what the app loaded at sign-in
    const api = mockApi({ '/user': { data: demoUser }, 'GET /cart': () => ({ data: serverCart }) })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ signedIn: true, initialEntry: '/', routes: { '/': <Link to="/checkout">Go to checkout</Link>, ...routes } })
    await vi.waitFor(() => expect(api.calls.filter((c) => c === '/cart')).toHaveLength(1))

    serverCart = makeCart() // emptied in another tab / device
    await userEvent.click(screen.getByRole('link', { name: 'Go to checkout' }))

    expect(await screen.findByText('Nothing to check out')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pay/ })).not.toBeInTheDocument()
    expect(api.calls.filter((c) => c === '/cart')).toHaveLength(2)
  })

  it('reloads the server cart when checkout is refused because the cart is empty (422)', async () => {
    let serverCart = makeCart([{}])
    const api = mockApi({
      '/user': { data: demoUser },
      'GET /cart': () => ({ data: serverCart }),
      'POST /checkout': () => {
        serverCart = makeCart()
        return { status: 422, body: { message: 'Your cart is empty.' } }
      },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ signedIn: true, initialEntry: '/checkout', routes })

    await userEvent.click(await screen.findByRole('button', { name: /Pay/ }))

    expect(await screen.findByText('Nothing to check out')).toBeInTheDocument()
    expect(screen.queryByText('Elden Ring')).not.toBeInTheDocument()
  })
})
