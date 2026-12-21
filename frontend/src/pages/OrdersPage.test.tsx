import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { demoUser, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { maskKey } from '../utils/format'
import { OrderDetailsPage } from './OrderDetailsPage'
import { OrdersPage } from './OrdersPage'

const routes = {
  '/orders': <ProtectedRoute><OrdersPage /></ProtectedRoute>,
  '/orders/:orderId': <ProtectedRoute><OrderDetailsPage /></ProtectedRoute>,
}

const page = (data: unknown[]) => ({ data, links: {}, meta: { current_page: 1, last_page: 1, per_page: 10, total: data.length, from: 1, to: data.length } })

describe('Order history', () => {
  it('lists orders with status, date and total', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        mockApi({
          '/user': { data: demoUser },
          'GET /orders': page([
            { id: 7, status: 'failed', total: '10.00', currency: 'EUR', created_at: '2026-12-21T10:00:00Z', items_count: 1, titles: ['Minecraft'] },
            { id: 5, status: 'paid', total: '69.58', currency: 'EUR', created_at: '2026-12-20T10:00:00Z', items_count: 2, titles: ['Elden Ring'] },
          ]),
        }).fetchMock,
      ),
    )
    renderApp({ signedIn: true, initialEntry: '/orders', routes })

    const links = await screen.findAllByRole('link', { name: /Order #/ })
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/orders/7', '/orders/5'])
    expect(screen.getByText('Payment failed')).toBeInTheDocument()
    expect(screen.getByText('€69.58')).toBeInTheDocument()
    expect(screen.getByText(/2 keys/)).toBeInTheDocument()
  })

  it('shows an empty state for new customers', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { data: demoUser }, 'GET /orders': page([]) }).fetchMock))
    renderApp({ signedIn: true, initialEntry: '/orders', routes })

    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
  })

  it('shows "not found" for an order that is not mine', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { data: demoUser } }).fetchMock)) // /orders/99 -> 404
    renderApp({ signedIn: true, initialEntry: '/orders/99', routes })

    expect(await screen.findByText('Order not found')).toBeInTheDocument()
  })
})

describe('maskKey', () => {
  it('hides the middle groups of a key', () => {
    expect(maskKey('DEMO-7KQ2M-X9PLA-3RT8C-WB4ZN')).toBe('DEMO-•••••-•••••-•••••-WB4ZN')
  })
})
