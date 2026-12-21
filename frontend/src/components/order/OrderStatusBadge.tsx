import type { OrderStatus } from '../../types/api'

const STYLES: Record<OrderStatus, { label: string; className: string }> = {
  paid: { label: 'Paid', className: 'bg-deal text-cta-ink' },
  failed: { label: 'Payment failed', className: 'bg-danger text-cta-ink' },
  pending: { label: 'Pending', className: 'bg-cta text-cta-ink' },
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const style = STYLES[status]
  return <span className={`inline-block px-2 py-0.5 text-xs font-extrabold uppercase ${style.className}`}>{style.label}</span>
}
