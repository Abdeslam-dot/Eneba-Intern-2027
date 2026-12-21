import { Link, NavLink } from 'react-router'
import { Logo } from './Logo'
import { SearchBar } from './SearchBar'

const navLinks = [
  { to: '/store', label: 'All products' },
  { to: '/store?category=rpg,action-adventure,shooter,sports,racing,strategy,sandbox,indie', label: 'Games' },
  { to: '/store?category=gift-cards', label: 'Gift cards' },
  { to: '/store?category=subscriptions', label: 'Subscriptions' },
  { to: '/store?sort=newest', label: 'New' },
]

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-page shadow-lg shadow-black/20">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4">
        <Logo />
        {/* min-w-0 lets this flex item shrink below the input's natural width on small screens */}
        <div className="min-w-0 flex-1">
          <SearchBar />
        </div>
        <nav aria-label="Account" className="flex shrink-0 items-center gap-1">
          <Link to="/cart" className="p-2 text-muted hover:text-white" aria-label="Cart">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" strokeLinejoin="round" />
              <circle cx="9.5" cy="20" r="1.2" />
              <circle cx="17.5" cy="20" r="1.2" />
            </svg>
          </Link>
          <Link to="/login" className="flex items-center gap-2 p-2 text-sm font-bold text-muted hover:text-white">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
            </svg>
            <span className="hidden md:inline">Sign in</span>
          </Link>
        </nav>
      </div>

      <nav aria-label="Main" className="bg-page-deep">
        <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 text-sm font-semibold whitespace-nowrap">
          {navLinks.map((link) => (
            <li key={link.label}>
              <NavLink
                to={link.to}
                end
                className={({ isActive }) =>
                  `block px-3 py-2.5 hover:text-white ${isActive && link.to === '/store' ? 'text-white' : 'text-muted'}`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
