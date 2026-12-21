import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'

/** Temporary page for routes built in Phase 5 (checkout, order history). */
export function ComingSoonPage({ feature }: { feature: string }) {
  usePageTitle(feature)
  return (
    <div className="mx-auto max-w-7xl px-4 py-16">
      <EmptyState title={`${feature} is coming next`} action={<ButtonLink to="/store">Keep browsing</ButtonLink>}>
        This part of the demo is being built in the next development phase.
      </EmptyState>
    </div>
  )
}
