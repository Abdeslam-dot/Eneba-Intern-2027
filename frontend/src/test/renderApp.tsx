/* eslint-disable react-refresh/only-export-components -- test helper: never hot-reloaded in the browser */
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { AuthProvider } from '../context/AuthProvider'
import { CartProvider } from '../context/CartProvider'
import { setAuthToken } from '../services/apiClient'

/** Shows the current URL so tests can assert on navigation. */
export function CurrentUrl() {
  const location = useLocation()
  return <p data-testid="url">{location.pathname + location.search}</p>
}

interface Options {
  /** Start signed in (a token is stored; the fake API must answer GET /user). */
  signedIn?: boolean
  routes: Record<string, ReactElement>
  initialEntry: string | { pathname: string; state?: unknown }
}

/** Renders pages with the real providers and router, like the app does. */
export function renderApp({ signedIn = false, routes, initialEntry }: Options) {
  setAuthToken(signedIn ? 'test-token' : null)
  return render(
    <AuthProvider>
      <CartProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            {Object.entries(routes).map(([path, element]) => (
              <Route key={path} path={path} element={element} />
            ))}
            <Route path="*" element={<CurrentUrl />} />
          </Routes>
        </MemoryRouter>
      </CartProvider>
    </AuthProvider>,
  )
}
