import { useEffect, useState } from 'react'

import liveService from '../services/liveService'

// One shared poll of the tracker's live state for the whole dashboard.
export default function useLiveStatus(intervalMs = 2000) {
  const [state, setState] = useState({ live: null, failed: false })

  useEffect(() => {
    let cancelled = false

    const poll = async () => {
      try {
        const data = await liveService.getCurrent()

        if (!cancelled) {
          setState({
            live: {
              ...data,
              // difference between the server clock and this browser's
              clockOffset: data.serverTimeEpochMs - Date.now(),
            },
            failed: false,
          })
        }
      } catch {
        if (!cancelled) {
          setState((previous) => ({ ...previous, failed: true }))
        }
      }
    }

    const first = setTimeout(poll, 0)
    const timer = setInterval(poll, intervalMs)

    return () => {
      cancelled = true
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [intervalMs])

  return state
}
