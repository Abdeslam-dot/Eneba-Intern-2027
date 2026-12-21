import { useEffect } from 'react'

export function usePageTitle(title: string | null | undefined) {
  useEffect(() => {
    document.title = title ? `${title} | Keyrift` : 'Keyrift – Game keys marketplace'
  }, [title])
}
