import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import useDashboardRefresh from '../hooks/useDashboardRefresh'

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks() })

test('visible dashboards poll for completed appointments while hidden and unmounted pages stop refreshing', async () => {
  vi.useFakeTimers()
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  const fetcher = vi.fn().mockResolvedValue(undefined)
  const { unmount } = renderHook(() => useDashboardRefresh(fetcher))
  await act(async () => {})
  expect(fetcher).toHaveBeenCalledTimes(1)
  await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
  expect(fetcher).toHaveBeenLastCalledWith({ background: true })
  expect(fetcher).toHaveBeenCalledTimes(2)
  visibility.mockReturnValue('hidden')
  await act(async () => { await vi.advanceTimersByTimeAsync(30000) })
  expect(fetcher).toHaveBeenCalledTimes(2)
  unmount()
  visibility.mockReturnValue('visible')
  await act(async () => { await vi.advanceTimersByTimeAsync(30000); window.dispatchEvent(new Event('focus')) })
  expect(fetcher).toHaveBeenCalledTimes(2)
})

test('slow requests are coalesced and a later tab focus can fetch the latest earnings', async () => {
  let finish
  const fetcher = vi.fn().mockImplementationOnce(() => new Promise(resolve => { finish = resolve })).mockResolvedValue(undefined)
  renderHook(() => useDashboardRefresh(fetcher))
  await act(async () => {})
  await act(async () => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')) })
  expect(fetcher).toHaveBeenCalledTimes(1)
  await act(async () => { finish() })
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  expect(fetcher).toHaveBeenCalledTimes(2)
})
