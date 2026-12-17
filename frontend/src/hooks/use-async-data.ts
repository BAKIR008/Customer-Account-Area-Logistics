import { useCallback, useEffect, useRef, useState } from 'react'

export function useAsyncData<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await loader()
      if (mounted.current) setData(result)
    } catch (reason) {
      if (mounted.current) {
        setError(reason instanceof Error ? reason.message : 'Something went wrong. Please try again.')
      }
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [loader])

  useEffect(() => {
    void load()
  }, [load])

  return { data, error, loading, retry: load, setData }
}
