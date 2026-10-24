import { useCallback, useEffect, useRef } from 'react'

// Refresh visible financial dashboards after another tab/device changes an
// appointment. Coalesce requests so a slow response cannot start a poll backlog.
export default function useDashboardRefresh(fetcher) {
  const fetcherRef = useRef(fetcher)
  const pending = useRef(null)
  useEffect(() => { fetcherRef.current = fetcher }, [fetcher])

  const refresh = useCallback((background = false) => {
    if (pending.current) return pending.current
    pending.current = Promise.resolve()
      .then(() => fetcherRef.current({ background: background === true }))
      .finally(() => { pending.current = null })
    return pending.current
  }, [])

  useEffect(() => {
    // Each page fetcher owns its visible loading/error state.
    const run = background => { void refresh(background).catch(() => {}) }
    const onVisible = () => { if (document.visibilityState !== 'hidden') run(true) }
    run(false)
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    const timer = window.setInterval(onVisible, 30000)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refresh])

  return refresh
}
