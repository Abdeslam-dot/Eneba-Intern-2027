import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { makeProduct, mockApi } from '../../test/fixtures'
import { SearchBar } from './SearchBar'

function CurrentUrl() {
  const location = useLocation()
  return <p data-testid="url">{location.pathname + location.search}</p>
}

function renderSearch() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <SearchBar />
      <Routes>
        <Route path="*" element={<CurrentUrl />} />
      </Routes>
    </MemoryRouter>,
  )
}

const results = {
  '/search': {
    data: [makeProduct(), makeProduct({ id: 2, slug: 'elden-ring-xbox-live-europe', platform: { name: 'Xbox Live', slug: 'xbox-live' } })],
    meta: { query: 'eldn', count: 2 },
  },
}

describe('SearchBar', () => {
  it('shows debounced suggestions from the API', async () => {
    const api = mockApi(results)
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderSearch()

    await userEvent.type(screen.getByRole('combobox'), 'eldn')

    const options = await screen.findAllByRole('option')
    expect(options).toHaveLength(2)
    expect(within(options[1]).getByText('Xbox Live · Global')).toBeInTheDocument()
    // Debounce: one request for the final text, not one per keystroke.
    expect(api.calls).toEqual(['/search?q=eldn&limit=6'])
  })

  it('does not search for a single character', async () => {
    const api = mockApi(results)
    vi.stubGlobal('fetch', vi.fn(api.fetchMock))
    renderSearch()

    await userEvent.type(screen.getByRole('combobox'), 'e')
    await new Promise((resolve) => setTimeout(resolve, 350))
    expect(api.calls).toHaveLength(0)
  })

  it('opens the highlighted suggestion with the keyboard', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi(results).fetchMock))
    renderSearch()

    const input = screen.getByRole('combobox')
    await userEvent.type(input, 'eldn')
    await screen.findAllByRole('option')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(screen.getByTestId('url')).toHaveTextContent('/product/elden-ring-xbox-live-europe')
  })

  it('goes to the results page on Enter', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi(results).fetchMock))
    renderSearch()

    await userEvent.type(screen.getByRole('combobox'), 'elden ring{Enter}')

    expect(screen.getByTestId('url')).toHaveTextContent('/search?q=elden%20ring')
  })

  it('tells the user when nothing matches', async () => {
    vi.stubGlobal('fetch', vi.fn(mockApi({ '/search': { data: [], meta: { query: 'zzzz', count: 0 } } }).fetchMock))
    renderSearch()

    await userEvent.type(screen.getByRole('combobox'), 'zzzz')

    expect(await screen.findByText('No results for “zzzz”')).toBeInTheDocument()
  })
})
