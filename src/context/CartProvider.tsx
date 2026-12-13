import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CartContext, type CartContextValue } from '@/context/cart-context'
import {
  addItem,
  countItems,
  removeItem,
  sanitiseCartItems,
  setItemQuantity,
  toCartLines,
} from '@/lib/cart'
import { appStore, STORAGE_KEYS } from '@/lib/storage'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { CartItem, Product } from '@/types'

const loadItems = () => sanitiseCartItems(appStore.get<unknown>(STORAGE_KEYS.cart, []))

/**
 * Cart is device-local: React state persisted to localStorage. Order
 * creation re-prices everything server-side-equivalent in orders.service.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadItems)
  const [catalogue, setCatalogue] = useState<Record<string, Product>>({})
  const [isReady, setIsReady] = useState(() => items.length === 0)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const itemsRef = useRef(items)
  const catalogueRef = useRef<Record<string, Product>>({})

  const remember = useCallback((entries: Record<string, Product>) => {
    catalogueRef.current = { ...catalogueRef.current, ...entries }
    setCatalogue(catalogueRef.current)
  }, [])

  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next
    setItems(next)
    appStore.set(STORAGE_KEYS.cart, next)
  }, [])

  // Resolve products for restored lines; drop vanished products, clamp stock.
  // Re-runs when the db changes (admin deletes a product, stock changes).
  useEffect(() => {
    const restored = itemsRef.current
    if (restored.length === 0) {
      setIsReady(true)
      return
    }
    let cancelled = false
    productsService
      .getByIds([...new Set(restored.map((item) => item.productId))])
      .then((found) => {
        if (cancelled) return
        const byId = {
          ...Object.fromEntries(found.map((product) => [product.id, product])),
          ...catalogueRef.current,
        }
        remember(byId)
        const reconciled = itemsRef.current.flatMap((item) => {
          const product = byId[item.productId]
          if (!product) return []
          const quantity = Math.min(item.quantity, Math.max(product.stock, 0))
          return quantity > 0 ? [{ ...item, quantity }] : []
        })
        commit(reconciled)
      })
      .finally(() => {
        if (!cancelled) setIsReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [commit, remember])

  useEffect(() => {
    return onDbChange(() => {
      // Stock changed — re-resolve quietly.
      productsService
        .getByIds([...new Set(itemsRef.current.map((item) => item.productId))])
        .then((found) => {
          remember(Object.fromEntries(found.map((product) => [product.id, product])))
        })
    })
  }, [remember])

  const add = useCallback<CartContextValue['add']>(
    (product, quantity = 1, variantKey) => {
      const change = addItem(itemsRef.current, product, quantity, variantKey)
      remember({ [product.id]: product })
      commit(change.items)
      return change
    },
    [commit, remember],
  )

  const setQuantity = useCallback<CartContextValue['setQuantity']>(
    (product, quantity, variantKey) => {
      const change = setItemQuantity(itemsRef.current, product, quantity, variantKey)
      commit(change.items)
      return change
    },
    [commit],
  )

  const remove = useCallback(
    (productId: string, variantKey?: string) =>
      commit(removeItem(itemsRef.current, productId, variantKey)),
    [commit],
  )

  const clear = useCallback(() => commit([]), [commit])

  const value = useMemo<CartContextValue>(() => {
    const lines = toCartLines(items, catalogue)
    return {
      items,
      lines,
      itemCount: countItems(items),
      subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0),
      isReady,
      quantityOf: (productId, variantKey) =>
        items.find((item) => item.productId === productId && item.variantKey === variantKey)
          ?.quantity ?? 0,
      add,
      setQuantity,
      remove,
      clear,
      drawerOpen,
      setDrawerOpen,
    }
  }, [items, catalogue, isReady, add, setQuantity, remove, clear, drawerOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
