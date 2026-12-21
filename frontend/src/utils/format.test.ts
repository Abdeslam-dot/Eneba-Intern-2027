import { describe, expect, it } from 'vitest'
import { formatPrice, pluralize, regionColorClass } from './format'
import { pageNumbers } from './pagination'

describe('formatPrice', () => {
  it('formats decimal strings as euros', () => {
    expect(formatPrice('34.79')).toBe('€34.79')
    expect(formatPrice('1234.5')).toBe('€1,234.50')
  })
})

describe('regionColorClass', () => {
  it('gives each region its own colour and a fallback', () => {
    expect(regionColorClass('GLOBAL')).toBe('text-region-global')
    expect(regionColorClass('MARS')).toBe('text-muted')
  })
})

describe('pluralize', () => {
  it('uses singular only for one', () => {
    expect(pluralize(1, 'product')).toBe('1 product')
    expect(pluralize(0, 'product')).toBe('0 products')
  })
})

describe('pageNumbers', () => {
  it('shows neighbours, first, last and gaps', () => {
    expect(pageNumbers(6, 12)).toEqual([1, null, 5, 6, 7, null, 12])
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3])
  })
})
