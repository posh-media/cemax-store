import { useEffect, useState } from 'react'

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
  expired: boolean
}

function diff(target: number): Countdown {
  const remaining = Math.max(0, target - Date.now())
  return {
    days: Math.floor(remaining / 86_400_000),
    hours: Math.floor(remaining / 3_600_000) % 24,
    minutes: Math.floor(remaining / 60_000) % 60,
    seconds: Math.floor(remaining / 1000) % 60,
    expired: remaining === 0,
  }
}

/** Live countdown to an ISO timestamp, ticking once per second. */
export function useCountdown(isoEnd?: string): Countdown {
  const target = isoEnd ? Date.parse(isoEnd) : NaN
  const [state, setState] = useState<Countdown>(() =>
    Number.isNaN(target) ? { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true } : diff(target),
  )

  const [lastTarget, setLastTarget] = useState(target)
  // Object.is so NaN (no end date) doesn't look like a change every render.
  if (!Object.is(lastTarget, target)) {
    setLastTarget(target)
    setState(
      Number.isNaN(target)
        ? { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
        : diff(target),
    )
  }

  useEffect(() => {
    if (Number.isNaN(target)) return
    const timer = window.setInterval(() => setState(diff(target)), 1000)
    return () => window.clearInterval(timer)
  }, [target])

  return state
}
