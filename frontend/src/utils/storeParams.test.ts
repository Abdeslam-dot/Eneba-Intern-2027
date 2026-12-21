import { describe, expect, it } from 'vitest'
import { clearFilters, countActiveFilters, setParam, toggleListValue, toProductQuery } from './storeParams'

const params = (s: string) => new URLSearchParams(s)

describe('toProductQuery', () => {
  it('turns URL params into an API query', () => {
    expect(toProductQuery(params('q=elden&platform=steam,xbox-live&min_price=10&in_stock=1&sort=price_asc&page=2'))).toEqual({
      q: 'elden',
      platform: ['steam', 'xbox-live'],
      region: [],
      category: [],
      min_price: '10',
      max_price: undefined,
      in_stock: true,
      sort: 'price_asc',
      page: 2,
      per_page: 24,
    })
  })

  it('ignores unknown sort values and invalid pages', () => {
    const query = toProductQuery(params('sort=hacker&page=-3'))
    expect(query.sort).toBeUndefined()
    expect(query.page).toBeUndefined()
  })
})

describe('filter helpers', () => {
  it('toggles list values and resets to page 1', () => {
    const added = toggleListValue(params('platform=steam&page=3'), 'platform', 'xbox-live')
    expect(added.get('platform')).toBe('steam,xbox-live')
    expect(added.has('page')).toBe(false)

    const removed = toggleListValue(added, 'platform', 'steam')
    expect(removed.get('platform')).toBe('xbox-live')
    expect(toggleListValue(removed, 'platform', 'xbox-live').has('platform')).toBe(false)
  })

  it('removes a param when set to an empty value', () => {
    expect(setParam(params('min_price=5'), 'min_price', '').has('min_price')).toBe(false)
  })

  it('counts and clears filters but keeps search and sort', () => {
    const p = params('q=ring&sort=newest&platform=steam,psn&region=GLOBAL&max_price=20&in_stock=1')
    expect(countActiveFilters(p)).toBe(5)
    expect(clearFilters(p).toString()).toBe('q=ring&sort=newest')
  })
})
