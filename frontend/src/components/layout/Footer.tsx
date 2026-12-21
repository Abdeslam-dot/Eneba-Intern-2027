import { Link } from 'react-router'

export function Footer() {
  return (
    <footer className="mt-16 bg-page-deep">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm text-muted sm:grid-cols-3">
        <div>
          <p className="text-lg font-extrabold text-white">keyrift</p>
          <p className="mt-2">Compare sellers and get game keys, gift cards and subscriptions delivered instantly.</p>
        </div>
        <nav aria-label="Footer">
          <p className="mb-2 font-bold text-white">Shop</p>
          <ul className="space-y-1">
            <li><Link to="/store" className="hover:text-white">All products</Link></li>
            <li><Link to="/store?category=gift-cards" className="hover:text-white">Gift cards</Link></li>
            <li><Link to="/store?sort=newest" className="hover:text-white">New arrivals</Link></li>
          </ul>
        </nav>
        <div>
          <p className="mb-2 font-bold text-white">About this demo</p>
          <p>
            Internship project inspired by Eneba. Not affiliated with Eneba or any publisher. Sellers, keys and payments are
            fictional; no real money is charged.
          </p>
        </div>
      </div>
    </footer>
  )
}
