import { collection, mutate, respond } from '@/services/db'
import { generateId } from '@/lib/order-number'
import { validateCoupon, type CouponValidationResult } from '@/lib/coupons'
import type { Coupon } from '@/types'

export const couponsService = {
  /** Storefront: resolve + validate a code against a cart subtotal. */
  apply(code: string, subtotal: number): Promise<CouponValidationResult> {
    const coupon = collection('coupons').find(
      (entry) => entry.code === code.trim().toUpperCase(),
    )
    return respond(validateCoupon(coupon, subtotal), 250)
  },

  list(): Promise<Coupon[]> {
    return respond([...collection('coupons')])
  },

  create(input: Omit<Coupon, 'id' | 'code'> & { code: string }): Promise<Coupon> {
    const coupon: Coupon = {
      ...input,
      id: generateId('cpn'),
      code: input.code.trim().toUpperCase(),
    }
    mutate((db) => {
      db.coupons.push(coupon)
    })
    return respond({ ...coupon })
  },

  update(id: string, patch: Partial<Coupon>): Promise<void> {
    mutate((db) => {
      const index = db.coupons.findIndex((entry) => entry.id === id)
      if (index === -1) return
      const next = { ...db.coupons[index]!, ...patch, id }
      if (next.code) next.code = next.code.trim().toUpperCase()
      db.coupons[index] = next
    })
    return respond(undefined)
  },

  remove(id: string): Promise<void> {
    mutate((db) => {
      db.coupons = db.coupons.filter((entry) => entry.id !== id)
    })
    return respond(undefined)
  },
}
