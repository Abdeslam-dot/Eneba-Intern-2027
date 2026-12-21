import { ApiError } from '../../services/apiClient'
import { Button } from './Button'

/** Friendly message for any failed request, with an optional retry. */
export function ErrorMessage({ error, onRetry, title = 'Something went wrong' }: { error: Error; onRetry?: () => void; title?: string }) {
  const message =
    error instanceof ApiError && error.status === 404 ? 'We could not find what you were looking for.' : error.message

  return (
    <div role="alert" className="flex flex-col items-center gap-3 border border-danger/50 bg-danger/10 px-6 py-8 text-center">
      <p className="font-bold text-white">{title}</p>
      <p className="max-w-md text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
