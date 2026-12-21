import type { Money } from '../types/api'

const formatters = new Map<string, Intl.NumberFormat>()

/** "34.79" -> "€34.79". Formatting only: prices are never calculated in the browser. */
export function formatPrice(amount: Money, currency = 'EUR'): string {
  let formatter = formatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-IE', { style: 'currency', currency })
    formatters.set(currency, formatter)
  }
  return formatter.format(Number(amount))
}

/** Tailwind text colour for a region code, so regions are recognisable at a glance. */
export function regionColorClass(code: string): string {
  switch (code) {
    case 'GLOBAL':
      return 'text-region-global'
    case 'EUROPE':
      return 'text-region-europe'
    case 'NORTH_AMERICA':
      return 'text-region-north-america'
    default:
      return 'text-muted'
  }
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
