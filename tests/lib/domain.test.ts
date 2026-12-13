import { describe, expect, it } from 'vitest'
import { validateCoupon, calculateCouponDiscount } from '@/lib/coupons'
import {
  deliveryFeeForMethod,
  deliveryMethodFee,
  orderGrandTotal,
  standardDeliveryFee,
} from '@/lib/delivery'
import { formatNaira } from '@/lib/format'
import { fromKobo, toKobo } from '@/lib/money'
import { generateOrderNumber } from '@/lib/order-number'
import { appendTimeline, timelineEntry } from '@/lib/timeline'
import type { Coupon } from '@/types'

const coupon = (overrides: Partial<Coupon> = {}): Coupon => ({
  id: 'c1',
  code: 'TEST10',
  discountType: 'percentage',
  discountValue: 10,
  active: true,
  ...overrides,
})

describe('money', () => {
  it('converts Naira to kobo and back', () => {
    expect(toKobo(1500)).toBe(150000)
    expect(toKobo(0)).toBe(0)
    expect(fromKobo(150000)).toBe(1500)
    expect(fromKobo(199)).toBe(1.99)
    // round-trip survives floating point
    expect(fromKobo(toKobo(49999.99))).toBe(49999.99)
  })

  it('formats Naira with grouping', () => {
    expect(formatNaira(1950000)).toBe('₦1,950,000')
    expect(formatNaira(0)).toBe('₦0')
  })
})

describe('coupons', () => {
  it('applies a percentage discount capped at maximumDiscount', () => {
    const c = coupon({ discountValue: 20, maximumDiscount: 5000 })
    expect(calculateCouponDiscount(c, 100000)).toBe(5000)
    expect(calculateCouponDiscount(c, 10000)).toBe(2000)
  })

  it('applies a fixed discount capped at the subtotal', () => {
    const c = coupon({ discountType: 'fixed', discountValue: 8000 })
    expect(calculateCouponDiscount(c, 50000)).toBe(8000)
    expect(calculateCouponDiscount(c, 5000)).toBe(5000)
  })

  it('rejects unknown, inactive, expired and exhausted coupons', () => {
    expect(validateCoupon(undefined, 10000).ok).toBe(false)
    expect(validateCoupon(coupon({ active: false }), 10000).ok).toBe(false)
    expect(
      validateCoupon(coupon({ endDate: '2020-01-01T00:00:00Z' }), 10000).ok,
    ).toBe(false)
    expect(
      validateCoupon(coupon({ usageLimit: 2, usedCount: 2 }), 10000).ok,
    ).toBe(false)
  })

  it('rejects when below the minimum spend', () => {
    const result = validateCoupon(coupon({ minimumPurchase: 20000 }), 15000)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toContain('₦20,000')
  })

  it('accepts a valid coupon', () => {
    const result = validateCoupon(coupon(), 50000)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.discount).toBe(5000)
  })
})

describe('delivery', () => {
  it('uses per-state fees then falls back to other-states fee', () => {
    expect(standardDeliveryFee(10000, 'Lagos')).toBe(2500)
    expect(standardDeliveryFee(10000, 'Borno')).toBe(4500)
    expect(standardDeliveryFee(10000, undefined)).toBe(3500)
    expect(standardDeliveryFee(0, 'Lagos')).toBe(0)
  })

  it('express is 2x standard and pickup is free', () => {
    expect(deliveryMethodFee('standard', 2500)).toBe(2500)
    expect(deliveryMethodFee('express', 2500)).toBe(5000)
    expect(deliveryMethodFee('pickup', 2500)).toBe(0)
    expect(deliveryFeeForMethod(10000, 'express', 'Lagos')).toBe(5000)
    expect(deliveryFeeForMethod(10000, 'pickup', 'Lagos')).toBe(0)
  })

  it('computes the grand total', () => {
    expect(orderGrandTotal({ subtotal: 50000, discount: 5000, deliveryFee: 2500 }).total).toBe(47500)
    expect(orderGrandTotal({ subtotal: 5000, discount: 9000, deliveryFee: 2500 }).total).toBe(2500)
  })
})

describe('order numbers + timeline', () => {
  it('generates CEX-prefixed order numbers', () => {
    const number = generateOrderNumber(new Date('2026-12-13T10:00:00Z'))
    expect(number).toMatch(/^CEX-\d{6}-[A-Z0-9]{5}$/)
  })

  it('appends timeline entries in order', () => {
    let timeline = [timelineEntry('order_created')]
    timeline = appendTimeline(timeline, 'payment_successful')
    timeline = appendTimeline(timeline, 'order_confirmed')
    expect(timeline).toHaveLength(3)
    expect(timeline[2]!.label.length).toBeGreaterThan(0)
  })
})
