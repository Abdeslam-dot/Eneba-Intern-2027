export function LoadingIndicator({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-10 text-muted ${className}`}>
      <span className="size-5 animate-spin rounded-full border-2 border-white/25 border-t-cta" aria-hidden="true" />
      <span className="text-sm font-semibold">{label}</span>
    </div>
  )
}
