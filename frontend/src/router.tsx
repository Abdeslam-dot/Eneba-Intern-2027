import { createBrowserRouter } from 'react-router'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { MainLayout } from './layouts/MainLayout'
import { CartPage } from './pages/CartPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductPage } from './pages/ProductPage'
import { RegisterPage } from './pages/RegisterPage'
import { SearchPage } from './pages/SearchPage'
import { StorePage } from './pages/StorePage'

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      // Public
      { path: '/', element: <HomePage /> },
      { path: '/store', element: <StorePage /> },
      { path: '/search', element: <SearchPage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },

      // Signed-in users only (the API enforces this too)
      { path: '/cart', element: <ProtectedRoute><CartPage /></ProtectedRoute> },
      { path: '/checkout', element: <ProtectedRoute><ComingSoonPage feature="Checkout" /></ProtectedRoute> },
      { path: '/orders', element: <ProtectedRoute><ComingSoonPage feature="Order history" /></ProtectedRoute> },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
