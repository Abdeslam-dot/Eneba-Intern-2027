import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useApi } from '../../hooks/useApi'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { searchProducts } from '../../services/catalog'
import { formatPrice } from '../../utils/format'

const MIN_CHARS = 2

/**
 * Global search (lives in the header on every page).
 *  - Typing shows instant suggestions from GET /api/search (debounced, stale requests cancelled).
 *  - ArrowUp/ArrowDown move through suggestions, Enter opens one, Escape closes the list.
 *  - Enter with nothing highlighted (or the search button) opens the full results page.
 * Implements the ARIA "combobox" pattern so screen readers announce the suggestions.
 */
export function SearchBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const listId = useId()
  const containerRef = useRef<HTMLDivElement>(null)

  const [text, setText] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(-1)

  const query = useDebouncedValue(text.trim(), 250)
  const enabled = query.length >= MIN_CHARS
  const { data, previousData, loading } = useApi(enabled ? `search:${query}` : null, (signal) => searchProducts(query, 6, signal))
  // Keep the previous suggestions on screen while the next ones load (no flicker while typing).
  const suggestions = enabled ? ((data ?? previousData)?.data ?? []) : []

  // Close the list when clicking anywhere outside the search box.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  // Close the list after any navigation. React's recommended pattern for "reset state when
  // something changes": compare during render instead of using an effect.
  // The box also follows the URL: on /search it shows the current query, elsewhere it is cleared.
  const [lastLocationKey, setLastLocationKey] = useState(location.key)
  if (location.key !== lastLocationKey) {
    setLastLocationKey(location.key)
    setOpen(false)
    setText(location.pathname === '/search' ? (new URLSearchParams(location.search).get('q') ?? '') : '')
  }

  const goToResults = () => {
    const q = text.trim()
    if (!q) return
    setOpen(false)
    navigate(`/search?q=${encodeURIComponent(q)}`)
  }

  const goToProduct = (slug: string) => {
    setOpen(false)
    setText('')
    navigate(`/product/${slug}`)
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (open && highlighted >= 0 && suggestions[highlighted]) goToProduct(suggestions[highlighted].slug)
    else goToResults()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault()
      setOpen(true)
      setHighlighted((i) => (i + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault()
      setHighlighted((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (event.key === 'Escape') {
      setOpen(false)
      setHighlighted(-1)
    }
  }

  const showList = open && enabled

  return (
    <div ref={containerRef} className="relative w-full">
      <form role="search" onSubmit={onSubmit} className="flex border border-white/70 bg-page-deep focus-within:border-cta">
        <label htmlFor={`${listId}-input`} className="sr-only">
          Search games, gift cards and more
        </label>
        <input
          id={`${listId}-input`}
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
            setHighlighted(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search games, gift cards and more"
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlighted >= 0 ? `${listId}-option-${highlighted}` : undefined}
          className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm font-semibold placeholder:text-faint focus:outline-none"
        />
        <button type="submit" className="px-4 text-muted hover:text-white" aria-label="Search">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
        </button>
      </form>

      {showList && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 border border-line bg-surface shadow-2xl shadow-black/40">
          <ul id={listId} role="listbox" aria-label="Search suggestions">
            {suggestions.map((product, index) => (
              <li
                key={product.id}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={index === highlighted}
                onMouseDown={(event) => event.preventDefault() /* keep focus in the input */}
                onClick={() => goToProduct(product.slug)}
                onMouseEnter={() => setHighlighted(index)}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${index === highlighted ? 'bg-surface-raised' : ''}`}
              >
                {product.image_url && <img src={product.image_url} alt="" className="h-12 w-9 shrink-0 object-cover" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{product.title}</p>
                  <p className="text-xs text-muted">
                    {product.platform.name} · {product.region.name}
                  </p>
                </div>
                <span className="text-sm font-extrabold">
                  {product.price.amount ? formatPrice(product.price.amount) : <span className="text-faint">Sold out</span>}
                </span>
              </li>
            ))}
          </ul>
          {suggestions.length === 0 && (
            <p className="px-4 py-3 text-sm text-muted">{loading || query !== text.trim() ? 'Searching…' : `No results for “${query}”`}</p>
          )}
          {suggestions.length > 0 && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={goToResults}
              className="w-full border-t border-line px-4 py-2.5 text-left text-sm font-bold text-cta hover:bg-surface-raised"
            >
              See all results for “{text.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  )
}
