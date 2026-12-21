import { Link } from 'react-router'

/** Original logo for this demo (not Eneba's). */
export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Keyrift home">
      <svg viewBox="0 0 32 32" className="size-9" aria-hidden="true">
        <defs>
          <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffd23f" />
            <stop offset="1" stopColor="#ff5fa2" />
          </linearGradient>
        </defs>
        <rect x="5" y="5" width="22" height="22" rx="5" transform="rotate(45 16 16)" fill="url(#logo-gradient)" />
        <path d="M12 16h8M16 12v8" stroke="#2a0d6e" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="hidden text-2xl font-extrabold tracking-tight sm:inline">keyrift</span>
    </Link>
  )
}
