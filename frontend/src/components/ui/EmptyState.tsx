import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  children?: ReactNode
  action?: ReactNode
  /** Use 'h1' when the empty state IS the page (404s), so the page still has a main heading. */
  titleAs?: 'p' | 'h1' | 'h2'
}

export function EmptyState({ title, children, action, titleAs: Title = 'p' }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 border border-dashed border-line px-6 py-12 text-center">
      <svg viewBox="0 0 24 24" className="size-10 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5M8.5 11h5" strokeLinecap="round" />
      </svg>
      <Title className="text-lg font-bold">{title}</Title>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  )
}
