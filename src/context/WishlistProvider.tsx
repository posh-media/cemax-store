import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { WishlistContext } from '@/context/wishlist-context'
import { appStore, STORAGE_KEYS } from '@/lib/storage'

const loadIds = (): string[] => {
  const raw = appStore.get<unknown>(STORAGE_KEYS.wishlist, [])
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : []
}

/** Wishlist is a simple product-id set persisted to localStorage. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(loadIds)

  const toggle = useCallback((productId: string) => {
    let added = false
    setIds((current) => {
      added = !current.includes(productId)
      const next = added ? [...current, productId] : current.filter((id) => id !== productId)
      appStore.set(STORAGE_KEYS.wishlist, next)
      return next
    })
    return added
  }, [])

  const value = useMemo(
    () => ({
      ids,
      has: (productId: string) => ids.includes(productId),
      toggle,
    }),
    [ids, toggle],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
