import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeProduct, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { StorePage } from './StorePage'

const filters = {
  data: {
    platforms: [{ name: 'Steam', slug: 'steam', products_count: 2 }, { name: 'Xbox Live', slug: 'xbox-live', products_count: 1 }],
    regions: [{ name: 'Global', code: 'GLOBAL', products_count: 3 }],
    categories: [{ name: 'RPG', slug: 'rpg', products_count: 3 }],
    price: { min: '5.00', max: '60.00', currency: 'EUR' },
    sorts: ['popular', 'price_asc', 'price_desc', 'newest', 'title'],
  },
}
const page = (items: unknown[]) => ({ data: items, links: {}, meta: { current_page: 1, last_page: 1, per_page: 24, total: items.length, from: 1, to: items.length } })

describe('StorePage', () => {
  it('sends filters and sorting to the backend and shows its results', async () => {
    const api = mockApi({
      '/filters': filters,
      '/products': page([makeProduct({ title: 'Elden Ring' }), makeProduct({ id: 2, title: 'Hades II' })]),
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ initialEntry: '/store?region=GLOBAL', routes: { '/store': <StorePage /> } })

    expect(await screen.findByText('2 products')).toBeInTheDocument()
    expect(api.calls).toContain('/products?region=GLOBAL&per_page=24') // filters from the URL

    await userEvent.click(await screen.findByLabelText(/Steam/))
    await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'price_asc')

    expect(api.calls.at(-1)).toBe('/products?platform=steam&region=GLOBAL&sort=price_asc&per_page=24')
  })

  it('offers to clear filters when nothing matches', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/filters': filters, '/products': page([]) }).fetchMock))
    renderApp({ initialEntry: '/store?platform=xbox-live&max_price=1', routes: { '/store': <StorePage /> } })

    expect(await screen.findByText('No products match these filters')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument()
  })
})
