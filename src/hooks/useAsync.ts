import { useCallback, useEffect, useRef, useState } from 'react'

interface AsyncState<T> {
  key: string
  status: 'loading' | 'ready' | 'error'
  data: T | null
  error: string | null
}

/**
 * Runs an async loader and tracks loading/data/error state.
 * The loader re-runs whenever `key` changes or `retry` is called.
 */
export function useAsync<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({
    key,
    status: 'loading',
    data: null,
    error: null,
  })
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  const retryWaiters = useRef<Array<(status: 'ready' | 'error') => void>>([])

  const settleRetry = (status: 'ready' | 'error') => {
    const waiters = retryWaiters.current.splice(0)
    waiters.forEach((resolve) => resolve(status))
  }

  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let cancelled = false
    loadRef.current().then(
      (data) => {
        if (cancelled) return
        setState({ key, status: 'ready', data, error: null })
        settleRetry('ready')
      },
      (reason: unknown) => {
        if (cancelled) return
        const error =
          reason instanceof Error ? reason.message : 'Something went wrong. Please try again.'
        setState({ key, status: 'error', data: null, error })
        settleRetry('error')
      },
    )
    return () => {
      cancelled = true
    }
  }, [key, attempt])

  const retry = useCallback((): Promise<'ready' | 'error'> => {
    if (retryWaiters.current.length > 0) {
      return new Promise((resolve) => retryWaiters.current.push(resolve))
    }
    return new Promise((resolve) => {
      retryWaiters.current.push(resolve)
      setState((current) => ({ ...current, status: 'loading', error: null }))
      setAttempt((current) => current + 1)
    })
  }, [])

  const isCurrent = state.key === key
  return {
    data: isCurrent ? state.data : null,
    loading: !isCurrent || state.status === 'loading',
    error: isCurrent ? state.error : null,
    retry,
  }
}
