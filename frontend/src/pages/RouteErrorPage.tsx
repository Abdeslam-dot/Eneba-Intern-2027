import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { usePageTitle } from '../hooks/usePageTitle'

/**
 * Shown instead of a blank screen if a page crashes while rendering (a bug).
 * React Router catches the error and renders this "errorElement".
 */
export function RouteErrorPage() {
  const error = useRouteError()
  usePageTitle('Something went wrong')
  if (import.meta.env.DEV) console.error(error)

  const notFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-3xl font-extrabold">{notFound ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="mt-3 text-muted">
        {notFound ? 'The page you are looking for does not exist.' : 'An unexpected error occurred. Reloading the page usually helps.'}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="bg-cta px-5 py-2.5 text-sm font-bold text-cta-ink">
          Reload
        </button>
        <Link to="/" className="border border-white/80 px-5 py-2.5 text-sm font-bold">
          Homepage
        </Link>
      </div>
    </div>
  )
}
