import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'

/** Right side of the header: cart with item count, and sign-in link or account menu. */
export function AccountMenu() {
  const { user, status, logout } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const onLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <nav aria-label="Account" className="flex shrink-0 items-center gap-1">
      <Link to="/cart" className="relative p-2 text-muted hover:text-white" aria-label={`Cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" strokeLinejoin="round" />
          <circle cx="9.5" cy="20" r="1.2" />
          <circle cx="17.5" cy="20" r="1.2" />
        </svg>
        {itemCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-cta px-1 text-[11px] font-extrabold text-cta-ink" aria-hidden="true">
            {itemCount > 99 ? '99+' : itemCount}
          </span>
        )}
      </Link>

      {status === 'authenticated' && user ? (
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-haspopup="menu"
            className="flex items-center gap-2 p-2 text-sm font-bold text-muted hover:text-white"
          >
            <span className="grid size-7 place-items-center rounded-full bg-cta text-xs font-extrabold text-cta-ink" aria-hidden="true">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span className="hidden max-w-32 truncate md:inline">{user.name}</span>
          </button>
          {open && (
            <div role="menu" className="absolute right-0 z-40 mt-1 w-56 border border-line bg-surface py-1 shadow-2xl shadow-black/40">
              <p className="truncate px-4 py-2 text-xs text-faint">{user.email}</p>
              <Link role="menuitem" to="/orders" onClick={() => setOpen(false)} className="block px-4 py-2 text-sm hover:bg-surface-raised">
                My orders
              </Link>
              <button role="menuitem" type="button" onClick={onLogout} className="block w-full px-4 py-2 text-left text-sm hover:bg-surface-raised">
                Sign out
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link to="/login" className="flex items-center gap-2 p-2 text-sm font-bold text-muted hover:text-white">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
          </svg>
          <span className="hidden md:inline">Sign in</span>
        </Link>
      )}
    </nav>
  )
}
