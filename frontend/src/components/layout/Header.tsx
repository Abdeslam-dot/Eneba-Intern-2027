import { NavLink } from 'react-router'
import { AccountMenu } from './AccountMenu'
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
        <AccountMenu />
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
