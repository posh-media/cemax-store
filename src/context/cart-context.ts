import { createContext, useContext } from 'react'
import type { CartItem, CartLine, Product } from '@/types'
import type { CartChange } from '@/lib/cart'

export interface CartContextValue {
  items: CartItem[]
  lines: CartLine[]
  itemCount: number
  subtotal: number
  isReady: boolean
  quantityOf(productId: string, variantKey?: string): number
  add(product: Product, quantity?: number, variantKey?: string): CartChange
  setQuantity(product: Product, quantity: number, variantKey?: string): CartChange
  remove(productId: string, variantKey?: string): void
  clear(): void
  /** Cart drawer open state. */
  drawerOpen: boolean
  setDrawerOpen(open: boolean): void
}

export const CartContext = createContext<CartContextValue>({
  items: [],
  lines: [],
  itemCount: 0,
  subtotal: 0,
  isReady: true,
  quantityOf: () => 0,
  add: () => ({ items: [], quantity: 0, limited: false }),
  setQuantity: () => ({ items: [], quantity: 0, limited: false }),
  remove: () => {},
  clear: () => {},
  drawerOpen: false,
  setDrawerOpen: () => {},
})

export const useCart = () => useContext(CartContext)
