import { createContext, useContext } from 'react'

export interface WishlistContextValue {
  ids: string[]
  has(productId: string): boolean
  toggle(productId: string): boolean
}

export const WishlistContext = createContext<WishlistContextValue>({
  ids: [],
  has: () => false,
  toggle: () => false,
})

export const useWishlist = () => useContext(WishlistContext)
