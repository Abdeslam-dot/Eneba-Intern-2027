import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PriceDisplay } from './PriceDisplay'

describe('PriceDisplay', () => {
  it('shows the price and the "From" label', () => {
    render(<PriceDisplay showFrom price={{ amount: '34.79', original_amount: null, discount_percent: null, currency: 'EUR' }} />)
    expect(screen.getByText('€34.79')).toBeInTheDocument()
    expect(screen.getByText('From')).toBeInTheDocument()
  })

  it('shows the crossed-out original price and discount', () => {
    render(<PriceDisplay price={{ amount: '30.00', original_amount: '40.00', discount_percent: 25, currency: 'EUR' }} />)
    expect(screen.getByLabelText('Original price €40.00')).toBeInTheDocument()
    expect(screen.getByText('-25%')).toBeInTheDocument()
  })

  it('shows "Sold out" when there is no buyable offer', () => {
    render(<PriceDisplay price={{ amount: null, original_amount: null, discount_percent: null, currency: 'EUR' }} />)
    expect(screen.getByText('Sold out')).toBeInTheDocument()
  })
})
