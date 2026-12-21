import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { demoUser, makeCart, makeDetails, makeOffer, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { ProductPage } from './ProductPage'

function renderAt(slug: string, signedIn = false) {
  renderApp({ signedIn, initialEntry: `/product/${slug}`, routes: { '/product/:slug': <ProductPage /> } })
}

const catalogRoutes = {
  '/products/elden-ring-steam-global': { data: makeDetails() },
  '/products/elden-ring-steam-global/offers': { data: [makeOffer({ id: 7 })] },
}

describe('ProductPage', () => {
  it('shows a loading state, then the product and every seller offer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        mockApi({
          '/products/elden-ring-steam-global': { data: makeDetails() },
          '/products/elden-ring-steam-global/offers': {
            data: [
              makeOffer({ id: 1 }),
              makeOffer({ id: 2, seller: { name: 'KeyNest', slug: 'keynest', rating: '4.81' }, price: { amount: '40.99', original_amount: null, discount_percent: null, currency: 'EUR' } }),
              makeOffer({ id: 3, seller: { name: 'LootLane', slug: 'lootlane', rating: '4.45' }, stock: 0, in_stock: false }),
            ],
          },
        }).fetchMock,
      ),
    )
    renderAt('elden-ring-steam-global')

    expect(screen.getByRole('status')).toHaveTextContent('Loading product…')
    expect(await screen.findByRole('heading', { level: 1, name: 'Elden Ring' })).toBeInTheDocument()

    const offers = await screen.findAllByRole('listitem')
    expect(offers).toHaveLength(3)
    expect(within(offers[0]).getByText('Best price')).toBeInTheDocument()
    expect(within(offers[1]).queryByText('Best price')).not.toBeInTheDocument()
    expect(within(offers[2]).getByText('Sold out')).toBeInTheDocument()
    expect(within(offers[2]).getByRole('button', { name: /Add to cart – LootLane/ })).toBeDisabled()
  })

  it('shows a friendly page for an unknown product', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({}).fetchMock)) // every route -> 404
    renderAt('nope')

    expect(await screen.findByText('Product not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse the store' })).toHaveAttribute('href', '/store')
  })

  it('shows an error with a working retry when the server fails', async () => {
    let fail = true
    const ok = mockApi({ '/products/x': { data: makeDetails({ slug: 'x' }) }, '/products/x/offers': { data: [] } }).fetchMock
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string) => (fail ? new Response('{"message":"Server Error"}', { status: 500 }) : ok(input))),
    )
    renderAt('x')

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side')

    fail = false
    screen.getByRole('button', { name: 'Try again' }).click()

    expect(await screen.findByRole('heading', { level: 1, name: 'Elden Ring' })).toBeInTheDocument()
  })

  it('sends guests to sign in, remembering the offer they chose', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi(catalogRoutes).fetchMock))
    renderAt('elden-ring-steam-global')

    await userEvent.click(await screen.findByRole('button', { name: /Add to cart – PixelVault/ }))

    expect(screen.getByTestId('url')).toHaveTextContent('/login')
  })

  it('adds the offer to the cart for signed-in users', async () => {
    const api = mockApi({
      ...catalogRoutes,
      '/user': { data: demoUser },
      'GET /cart': { data: makeCart() },
      'POST /cart/items': { status: 201, body: { data: makeCart([{}]) } },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderAt('elden-ring-steam-global', true)

    await userEvent.click(await screen.findByRole('button', { name: /Add to cart – PixelVault/ }))

    expect(await screen.findByText("Added PixelVault's offer to your cart.")).toBeInTheDocument()
    // Only the offer id and quantity are sent; never a price.
    expect(api.requests.find((r) => r.method === 'POST')?.body).toEqual({ offer_id: 7, quantity: 1 })
    expect(api.requests.find((r) => r.method === 'POST')?.headers.Authorization).toBe('Bearer test-token')
  })

  it('shows the server message when adding fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        mockApi({
          ...catalogRoutes,
          '/user': { data: demoUser },
          'GET /cart': { data: makeCart() },
          'POST /cart/items': { status: 422, body: { message: 'Only 2 keys left for this offer.', errors: { offer_id: ['Only 2 keys left for this offer.'] } } },
        }).fetchMock,
      ),
    )
    renderAt('elden-ring-steam-global', true)

    await userEvent.click(await screen.findByRole('button', { name: /Add to cart – PixelVault/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 2 keys left for this offer.')
  })
})
