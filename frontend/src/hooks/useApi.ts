import { useCallback, useEffect, useState } from 'react'

interface Settled<T> {
  key: string
  attempt: number
  data: T | null
  error: Error | null
}

/**
 * Runs an async request whenever `key` changes and returns { data, error, loading, reload }.
 *
 * - `key` is a string that identifies the request (e.g. "products?platform=steam"). The
 *   fetcher closure must only depend on values encoded in the key. `null` = don't fetch.
 * - Every run gets an AbortController: when the key changes or the component unmounts, the
 *   previous request is cancelled, so a slow old response can never overwrite a newer one.
 * - Loading is *derived* (the last settled result belongs to another key), not stored, so
 *   the effect never sets state synchronously.
 * - `previousData` keeps the last result while a new one loads, so lists can stay visible
 *   (dimmed) instead of flashing to a skeleton on every filter change.
 */
export function useApi<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()

    fetcher(controller.signal)
      .then((data) => setSettled({ key, attempt, data, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return // cancelled on purpose
        setSettled({ key, attempt, data: null, error: error instanceof Error ? error : new Error(String(error)) })
      })

    return () => controller.abort()
    // The fetcher is a new function every render; `key` and `attempt` identify the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  const isCurrent = key !== null && settled !== null && settled.key === key && settled.attempt === attempt

  return {
    data: isCurrent ? settled.data : null,
    error: isCurrent ? settled.error : null,
    loading: key !== null && !isCurrent,
    previousData: settled?.data ?? null,
    reload,
  }
}
