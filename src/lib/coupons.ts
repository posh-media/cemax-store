import type { Coupon } from '@/types'
import { formatNaira } from '@/lib/format'

export type CouponValidationResult =
  | { ok: true; coupon: Coupon; discount: number; message: string }
  | { ok: false; reason: string }

const toMillis = (value?: string): number | null => {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : ms
}

export function calculateCouponDiscount(coupon: Coupon, subtotal: number): number {
  if (subtotal <= 0) return 0
  if (coupon.discountType === 'percentage') {
    const raw = Math.round((subtotal * coupon.discountValue) / 100)
    const capped =
      coupon.maximumDiscount != null && coupon.maximumDiscount > 0
        ? Math.min(raw, Math.round(coupon.maximumDiscount))
        : raw
    return Math.min(subtotal, capped)
  }
  return Math.min(subtotal, Math.round(coupon.discountValue))
}

export function validateCoupon(
  coupon: Coupon | undefined,
  subtotal: number,
  now = Date.now(),
): CouponValidationResult {
  if (!coupon) {
    return { ok: false, reason: 'This coupon code is not recognised.' }
  }
  if (coupon.active === false) {
    return { ok: false, reason: 'This coupon is no longer active.' }
  }

  const start = toMillis(coupon.startDate)
  const end = toMillis(coupon.endDate)
  if (start != null && now < start) {
    return { ok: false, reason: 'This coupon is not active yet.' }
  }
  if (end != null && now > end) {
    return { ok: false, reason: 'This coupon has expired.' }
  }

  if (
    coupon.usageLimit != null &&
    coupon.usedCount != null &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return { ok: false, reason: 'This coupon has reached its usage limit.' }
  }

  if (coupon.minimumPurchase != null && subtotal < coupon.minimumPurchase) {
    return {
      ok: false,
      reason: `This coupon requires a minimum spend of ${formatNaira(coupon.minimumPurchase)}.`,
    }
  }

  const discount = calculateCouponDiscount(coupon, subtotal)
  if (discount <= 0) {
    return { ok: false, reason: 'This coupon does not apply to this order.' }
  }

  return { ok: true, coupon, discount, message: 'Coupon applied.' }
}
