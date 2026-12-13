import type { CartItem, CartLine, Product } from '@/types'
import { unitPriceFor, variantFromKey } from '@/lib/variants'

/** Pure cart logic — no React, no storage. Safe to unit test as-is. */

export interface CartChange {
  items: CartItem[]
  /** Quantity that actually ended up in the cart for this line. */
  quantity: number
  /** True when the requested quantity was reduced to fit available stock. */
  limited: boolean
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const sameLine = (a: CartItem, productId: string, variantKey?: string) =>
  a.productId === productId && a.variantKey === variantKey

export function addItem(
  items: CartItem[],
  product: Product,
  quantity = 1,
  variantKey?: string,
): CartChange {
  const existing = items.find((item) => sameLine(item, product.id, variantKey))
  const requested = (existing?.quantity ?? 0) + Math.max(1, Math.floor(quantity))
  const next = clamp(requested, 0, product.stock)
  const limited = next < requested

  if (next === 0) return { items, quantity: 0, limited }
  if (existing) {
    return {
      items: items.map((item) =>
        sameLine(item, product.id, variantKey) ? { ...item, quantity: next } : item,
      ),
      quantity: next,
      limited,
    }
  }
  return {
    items: [...items, { productId: product.id, variantKey, quantity: next }],
    quantity: next,
    limited,
  }
}

export function setItemQuantity(
  items: CartItem[],
  product: Product,
  quantity: number,
  variantKey?: string,
): CartChange {
  const requested = Math.floor(quantity)
  if (!Number.isFinite(requested) || requested <= 0) {
    return {
      items: removeItem(items, product.id, variantKey),
      quantity: 0,
      limited: false,
    }
  }
  const next = clamp(requested, 1, Math.max(product.stock, 1))
  return {
    items: items.map((item) =>
      sameLine(item, product.id, variantKey) ? { ...item, quantity: next } : item,
    ),
    quantity: next,
    limited: next < requested,
  }
}

export const removeItem = (items: CartItem[], productId: string, variantKey?: string) =>
  items.filter((item) => !sameLine(item, productId, variantKey))

export function toCartLines(items: CartItem[], catalogue: Record<string, Product>): CartLine[] {
  return items.flatMap((item) => {
    const product = catalogue[item.productId]
    if (!product) return []
    const variant = variantFromKey(product, item.variantKey)
    const unitPrice = variant?.unitPrice ?? unitPriceFor(product, item.variantKey)
    return [
      {
        product,
        variant,
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      },
    ]
  })
}

export const countItems = (items: CartItem[]) =>
  items.reduce((sum, item) => sum + item.quantity, 0)

export function sanitiseCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is CartItem =>
      typeof item?.productId === 'string' &&
      (item.variantKey === undefined || typeof item.variantKey === 'string') &&
      Number.isInteger(item?.quantity) &&
      item.quantity > 0,
  )
}
