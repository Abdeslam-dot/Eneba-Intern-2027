import { useSyncExternalStore } from 'react'
import { getSlowRequestCount, subscribeToSlowRequests } from '../../services/apiClient'

/**
 * Explains long waits: the demo API runs on a free host that sleeps when idle and takes
 * about a minute to wake up. Shown only while a request has been pending for 3+ seconds.
 */
export function SlowServerNotice() {
  const slow = useSyncExternalStore(subscribeToSlowRequests, getSlowRequestCount)
  if (slow === 0) return null

  return (
    <div role="status" className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[92vw] items-center gap-3 border border-cta bg-surface px-4 py-3 text-sm shadow-2xl shadow-black/50">
      <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-cta" aria-hidden="true" />
      <span>
        <strong className="font-bold">Waking up the demo server…</strong> It runs on free hosting and can take up to a minute after a
        quiet period.
      </span>
    </div>
  )
}
