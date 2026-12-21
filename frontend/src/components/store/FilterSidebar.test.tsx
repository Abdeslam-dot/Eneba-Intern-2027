import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Filters } from '../../types/api'
import { FilterSidebar } from './FilterSidebar'

const filters: Filters = {
  platforms: [
    { name: 'Steam', slug: 'steam', products_count: 14 },
    { name: 'Xbox Live', slug: 'xbox-live', products_count: 8 },
  ],
  regions: [{ name: 'Europe', code: 'EUROPE', products_count: 14 }],
  categories: [{ name: 'RPG', slug: 'rpg', products_count: 8 }],
  price: { min: '6.19', max: '64.89', currency: 'EUR' },
  sorts: ['popular', 'price_asc'],
}

function renderSidebar(query = '') {
  const onChange = vi.fn<(next: URLSearchParams) => void>()
  render(<FilterSidebar filters={filters} params={new URLSearchParams(query)} onChange={onChange} />)
  const lastParams = () => onChange.mock.lastCall?.[0].toString()
  return { onChange, lastParams }
}

describe('FilterSidebar', () => {
  it('lists the options returned by the API with their counts', () => {
    renderSidebar()
    expect(screen.getByLabelText(/Steam/).closest('label')).toHaveTextContent('Steam14')
    expect(screen.getByLabelText(/Xbox Live/).closest('label')).toHaveTextContent('Xbox Live8')
    expect(screen.getByLabelText(/Europe/)).toBeInTheDocument()
  })

  it('adds a platform to the URL params and returns to page 1', async () => {
    const { lastParams } = renderSidebar('platform=steam&page=2')
    expect(screen.getByLabelText(/Steam/)).toBeChecked()

    await userEvent.click(screen.getByLabelText(/Xbox Live/))

    expect(lastParams()).toBe('platform=steam%2Cxbox-live')
  })

  it('applies the price range together and blocks max < min', async () => {
    const { onChange, lastParams } = renderSidebar()

    await userEvent.type(screen.getByLabelText('Minimum price'), '30')
    await userEvent.type(screen.getByLabelText('Maximum price'), '10')
    expect(screen.getByText('Max must be at least min.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Apply price' })).toBeDisabled()

    await userEvent.clear(screen.getByLabelText('Maximum price'))
    await userEvent.type(screen.getByLabelText('Maximum price'), '50')
    await userEvent.click(screen.getByRole('button', { name: 'Apply price' }))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(lastParams()).toBe('min_price=30&max_price=50')
  })

  it('clears all filters but keeps the search text', async () => {
    const { lastParams } = renderSidebar('q=ring&platform=steam&region=EUROPE')

    await userEvent.click(screen.getByRole('button', { name: 'Clear all (2)' }))

    expect(lastParams()).toBe('q=ring')
  })
})
