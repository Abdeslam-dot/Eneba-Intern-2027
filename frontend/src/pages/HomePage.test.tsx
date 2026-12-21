import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { makeProduct, mockApi } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { HomePage } from './HomePage'

const layout = {
  data: [
    { key: 'hero', title: 'Featured', endpoint: '/api/homepage/hero' },
    { key: 'deals', title: 'Special deals', endpoint: '/api/homepage/deals' },
    { key: 'best_sellers', title: 'Best sellers', endpoint: '/api/homepage/best-sellers' },
  ],
}
const banner = { id: 1, title: 'Winter sale', subtitle: null, image_url: 'x.svg', cta: { label: 'Shop now', url: '/store' } }

describe('HomePage', () => {
  it('renders the blocks the backend lists, in that order, each from its own endpoint', async () => {
    const api = mockApi({
      '/homepage': layout,
      '/homepage/hero': { data: [banner], meta: { key: 'hero', title: 'Featured' } },
      '/homepage/deals': { data: [makeProduct({ title: 'Deal Game' })], meta: { key: 'deals', title: 'Special deals' } },
      '/homepage/best-sellers': { data: [makeProduct({ id: 2, title: 'Top Game' })], meta: { key: 'best_sellers', title: 'Best sellers' } },
    })
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderApp({ initialEntry: '/', routes: { '/': <HomePage /> } })

    expect(await screen.findByRole('heading', { name: 'Winter sale' })).toBeInTheDocument()
    const headings = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
    expect(headings).toEqual(['Winter sale', 'Special deals', 'Best sellers']) // backend order, not hardcoded
    expect(await screen.findByText('Deal Game')).toBeInTheDocument()
    expect(api.calls).toEqual(expect.arrayContaining(['/homepage', '/homepage/hero', '/homepage/deals', '/homepage/best-sellers']))
  })

  it('keeps working when one block fails: only that block shows an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        mockApi({
          '/homepage': layout,
          '/homepage/hero': { data: [banner], meta: {} },
          '/homepage/deals': { status: 500, body: { message: 'boom' } },
          '/homepage/best-sellers': { data: [makeProduct({ title: 'Top Game' })], meta: {} },
        }).fetchMock,
      ),
    )
    renderApp({ initialEntry: '/', routes: { '/': <HomePage /> } })

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('Could not load special deals')).toBeInTheDocument()
    expect(within(alert).getByText('Something went wrong on our side. Please try again in a moment.')).toBeInTheDocument()
    expect(await screen.findByText('Top Game')).toBeInTheDocument() // other blocks still render
  })
})
