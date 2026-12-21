import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from '../../services/apiClient'
import { SlowServerNotice } from './SlowServerNotice'

describe('SlowServerNotice', () => {
  afterEach(() => vi.useRealTimers())

  it('appears while a request takes more than 3 seconds and disappears when it finishes', async () => {
    vi.useFakeTimers()
    let respond: (r: Response) => void = () => {}
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => (respond = resolve))))
    render(<SlowServerNotice />)

    const request = apiRequest('GET', '/products')
    await act(() => vi.advanceTimersByTimeAsync(2900))
    expect(screen.queryByText(/Waking up the demo server/)).not.toBeInTheDocument()

    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(screen.getByText(/Waking up the demo server/)).toBeInTheDocument()

    await act(async () => {
      respond(new Response('{"data":[]}', { status: 200 }))
      await request
    })
    expect(screen.queryByText(/Waking up the demo server/)).not.toBeInTheDocument()
  })
})
