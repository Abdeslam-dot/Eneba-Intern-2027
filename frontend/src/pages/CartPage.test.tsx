import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { demoUser, makeCart, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { CartPage } from './CartPage'

const cartRoute = { '/cart': <ProtectedRoute><CartPage /></ProtectedRoute> }

describe('CartPage', () => {
  it('redirects guests to the sign-in page', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({}).fetchMock))
    renderApp({ initialEntry: '/cart', routes: cartRoute })

    expect(await screen.findByTestId('url')).toHaveTextContent('/login')
  })

  it('shows lines and the server-calculated total', async () => {
    const cart = makeCart([{ quantity: 2, line_total: '69.58' }, { id: 2, product: { slug: 'x', title: 'Minecraft', image_url: null, platform: { name: 'Xbox Live', slug: 'xbox-live' }, region: { name: 'Global', code: 'GLOBAL' } }, line_total: '18.29' }])
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { data: demoUser }, 'GET /cart': { data: cart } }).fetchMock))
    renderApp({ signedIn: true, initialEntry: '/cart', routes: cartRoute })

    const lines = await screen.findAllByRole('listitem')
    expect(lines).toHaveLength(2)
    expect(within(lines[0]).getByText('€69.58')).toBeInTheDocument()
    expect(within(screen.getByLabelText('Order summary')).getByText('€87.87')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to checkout' })).toHaveAttribute('href', '/checkout')
  })

  it('updates quantities and removes lines through the API', async () => {
    const api = mockApi({
      '/user': { data: demoUser },
      'GET /cart': { data: makeCart([{}]) },
      'PATCH /cart/items/1': { data: makeCart([{ quantity: 3, line_total: '104.37' }]) },
      'DELETE /cart/items/1': { data: makeCart() },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ signedIn: true, initialEntry: '/cart', routes: cartRoute })

    await userEvent.selectOptions(await screen.findByLabelText('Quantity for Elden Ring'), '3')
    expect(await screen.findAllByText('€104.37')).toHaveLength(2) // line + total
    expect(api.requests.find((r) => r.method === 'PATCH')?.body).toEqual({ quantity: 3 })

    await userEvent.click(screen.getByRole('button', { name: 'Remove Elden Ring from cart' }))
    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument()
  })

  it('flags lines that can no longer be bought and hides checkout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(mockApi({ '/user': { data: demoUser }, 'GET /cart': { data: makeCart([{ issue: 'sold_out', max_quantity: 0, stock: 0 }]) } }).fetchMock),
    )
    renderApp({ signedIn: true, initialEntry: '/cart', routes: cartRoute })

    expect(await screen.findByText(/Sold out. Please remove it/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Go to checkout' })).not.toBeInTheDocument()
  })

  it('signs the user out when the stored token has expired', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { status: 401, body: { message: 'Unauthenticated.' } } }).fetchMock))
    renderApp({ signedIn: true, initialEntry: '/cart', routes: cartRoute })

    expect(await screen.findByTestId('url')).toHaveTextContent('/login')
  })

  it('re-reads the server cart when the browser tab becomes visible again', async () => {
    let serverCart = makeCart([{}])
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/user': { data: demoUser }, 'GET /cart': () => ({ data: serverCart }) }).fetchMock))
    renderApp({ signedIn: true, initialEntry: '/cart', routes: cartRoute })
    expect(await screen.findByText('Elden Ring')).toBeInTheDocument()

    serverCart = makeCart() // e.g. the order was paid in another tab
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))

    expect(await screen.findByText('Your cart is empty')).toBeInTheDocument()
    expect(screen.queryByText('Elden Ring')).not.toBeInTheDocument()
  })
})
