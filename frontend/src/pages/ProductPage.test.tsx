import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { makeDetails, makeOffer, mockApi } from '../test/fixtures'
import { ProductPage } from './ProductPage'

function renderAt(slug: string) {
  render(
    <MemoryRouter initialEntries={[`/product/${slug}`]}>
      <Routes>
        <Route path="/product/:slug" element={<ProductPage />} />
      </Routes>
    </MemoryRouter>,
  )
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
    expect(within(offers[2]).getByRole('button', { name: /Add LootLane offer to cart/ })).toBeDisabled()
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

    expect(await screen.findByRole('alert')).toHaveTextContent('Server Error')

    fail = false
    screen.getByRole('button', { name: 'Try again' }).click()

    expect(await screen.findByRole('heading', { level: 1, name: 'Elden Ring' })).toBeInTheDocument()
  })
})
