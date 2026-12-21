import { pageNumbers } from '../../utils/pagination'

interface PaginationProps {
  page: number
  lastPage: number
  onChange: (page: number) => void
}

/** Previous / numbered pages / next, with "…" gaps for long ranges. */
export function Pagination({ page, lastPage, onChange }: PaginationProps) {
  if (lastPage <= 1) return null

  const pages = pageNumbers(page, lastPage)
  const item = 'min-w-10 px-3 py-2 text-sm font-bold'

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
      <button type="button" className={`${item} hover:bg-white/10 disabled:opacity-40`} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ‹ Prev
      </button>
      {pages.map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} className="px-2 text-faint">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`${item} ${p === page ? 'bg-cta text-cta-ink' : 'hover:bg-white/10'}`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className={`${item} hover:bg-white/10 disabled:opacity-40`}
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
      >
        Next ›
      </button>
    </nav>
  )
}
