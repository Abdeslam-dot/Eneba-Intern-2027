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

const dateFormatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

/** "2026-12-21T14:05:00+00:00" -> "21 Dec 2026, 16:05" (in the user's time zone). */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

/** "DEMO-7KQ2M-X9PLA-3RT8C-WB4ZN" -> "DEMO-•••••-•••••-•••••-WB4ZN" */
export function maskKey(code: string): string {
  const parts = code.split('-')
  return parts.map((part, i) => (i === 0 || i === parts.length - 1 ? part : '•'.repeat(part.length))).join('-')
}
