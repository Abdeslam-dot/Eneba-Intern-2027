import { Outlet, ScrollRestoration } from 'react-router'
import { Footer } from '../components/layout/Footer'
import { Header } from '../components/layout/Header'
import { SlowServerNotice } from '../components/layout/SlowServerNotice'

/** Shared frame for every page: header (with global search), content, footer. */
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-cta focus:p-3 focus:text-cta-ink">
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <SlowServerNotice />
      <ScrollRestoration />
    </div>
  )
}
