import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="mx-auto max-w-7xl px-4 py-16">
      <EmptyState titleAs="h1" title="Page not found" action={<ButtonLink to="/">Back to the homepage</ButtonLink>}>
        The page you are looking for does not exist.
      </EmptyState>
    </div>
  )
}
