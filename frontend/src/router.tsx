import { createBrowserRouter } from 'react-router'
import { MainLayout } from './layouts/MainLayout'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductPage } from './pages/ProductPage'
import { SearchPage } from './pages/SearchPage'
import { StorePage } from './pages/StorePage'

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/store', element: <StorePage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      // Replaced by real pages in Phase 4.
      { path: '/login', element: <ComingSoonPage feature="Sign in" /> },
      { path: '/cart', element: <ComingSoonPage feature="Cart" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
