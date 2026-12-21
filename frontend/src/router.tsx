import { createBrowserRouter } from 'react-router'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { MainLayout } from './layouts/MainLayout'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrderDetailsPage } from './pages/OrderDetailsPage'
import { OrdersPage } from './pages/OrdersPage'
import { PaymentResultPage } from './pages/PaymentResultPage'
import { ProductPage } from './pages/ProductPage'
import { RegisterPage } from './pages/RegisterPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { SearchPage } from './pages/SearchPage'
import { StorePage } from './pages/StorePage'

export const router = createBrowserRouter([
  {
    element: <MainLayout />,
    errorElement: <RouteErrorPage />, // the layout itself crashed: full-page error
    children: [
      {
        // A page crashed: show the error inside the normal header and footer.
        errorElement: <RouteErrorPage />,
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
          { path: '/checkout', element: <ProtectedRoute><CheckoutPage /></ProtectedRoute> },
          { path: '/checkout/result/:orderId', element: <ProtectedRoute><PaymentResultPage /></ProtectedRoute> },
          { path: '/orders', element: <ProtectedRoute><OrdersPage /></ProtectedRoute> },
          { path: '/orders/:orderId', element: <ProtectedRoute><OrderDetailsPage /></ProtectedRoute> },

          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
