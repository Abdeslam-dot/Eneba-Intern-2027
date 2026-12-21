import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { makeProduct } from '../../test/fixtures'
import { ProductCard } from './ProductCard'

describe('ProductCard', () => {
  it('links to the product page and shows its key information', () => {
    render(
      <MemoryRouter>
        <ProductCard product={makeProduct()} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link')).toHaveAttribute('href', '/product/elden-ring-steam-global')
    expect(screen.getByRole('heading', { name: 'Elden Ring' })).toBeInTheDocument()
    expect(screen.getByText('Steam')).toBeInTheDocument()
    expect(screen.getByText('Global')).toHaveClass('text-region-global')
    expect(screen.getByText('€34.79')).toBeInTheDocument()
    expect(screen.getByText('3 sellers')).toBeInTheDocument()
  })

  it('shows a discount badge', () => {
    render(
      <MemoryRouter>
        <ProductCard product={makeProduct({ price: { amount: '30.00', original_amount: '40.00', discount_percent: 25, currency: 'EUR' } })} />
      </MemoryRouter>,
    )
    expect(screen.getAllByText('-25%')).toHaveLength(2) // badge on the image + next to the price
  })
})
