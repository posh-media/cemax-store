import type { AppSettings, DeliveryMethodId } from '@/types'

/**
 * Cemax delivery pricing: per-state standard fees configurable in
 * Admin → Settings. Express is exactly 2× standard; pickup is free — no
 * separate fee fields to drift (same model as Squar2Cart).
 */
export const DEFAULT_DELIVERY_FEES = {
  defaultFee: 3500,
  byState: {
    Lagos: 2500,
    Ogun: 3000,
    Oyo: 3500,
    Osun: 3500,
    Ondo: 3500,
    Ekiti: 3500,
    'FCT (Abuja)': 3000,
  } as Record<string, number>,
  otherStatesFee: 4500,
} as const

export interface DeliveryMethodInfo {
  id: DeliveryMethodId
  label: string
  /** Customer-facing estimate snapshot stored on orders. */
  estimate: string
  /** Short hint shown under the option at checkout. */
  note?: string
}

export const DELIVERY_METHODS: readonly DeliveryMethodInfo[] = [
  {
    id: 'standard',
    label: 'Standard Delivery',
    estimate: '2–5 working days',
  },
  {
    id: 'express',
    label: 'Express Delivery',
    estimate: '1–2 working days',
    note: 'Priority dispatch — twice the standard delivery fee.',
  },
  {
    id: 'pickup',
    label: 'Store Pickup',
    estimate: 'Ready within 24 hours',
    note: 'Collect your order at our store — pickup details are sent after ordering.',
  },
]

export function isDeliveryMethodId(value: unknown): value is DeliveryMethodId {
  return value === 'standard' || value === 'express' || value === 'pickup'
}

/** Display info for a stored method id; unknown values read as standard. */
export function deliveryMethodInfo(id: unknown): DeliveryMethodInfo {
  return DELIVERY_METHODS.find((method) => method.id === id) ?? DELIVERY_METHODS[0]!
}

/** Fee for a delivery method given the already-resolved standard fee. */
export function deliveryMethodFee(method: DeliveryMethodId, standardFee: number): number {
  if (method === 'pickup') return 0
  if (method === 'express') return standardFee * 2
  return standardFee
}

/** Resolve the standard fee for a state from settings (or defaults). */
export function standardDeliveryFee(
  subtotal: number,
  state: string | undefined,
  settings?: AppSettings,
): number {
  if (subtotal <= 0) return 0
  const configured = settings?.deliveryFees
  const byState = configured?.byState ?? DEFAULT_DELIVERY_FEES.byState
  const fallback = configured?.defaultFee ?? DEFAULT_DELIVERY_FEES.defaultFee
  const other = configured?.otherStatesFee ?? DEFAULT_DELIVERY_FEES.otherStatesFee
  if (!state?.trim()) return fallback
  const trimmed = state.trim()
  return byState[trimmed] ?? byState[trimmed.toLowerCase()] ?? other
}

/** Single entry point used by both cart estimates and order totals. */
export function deliveryFeeForMethod(
  subtotal: number,
  method: DeliveryMethodId,
  state: string | undefined,
  settings?: AppSettings,
): number {
  return deliveryMethodFee(method, standardDeliveryFee(subtotal, state, settings))
}

/** Authoritative order total math — the only place totals are computed. */
export function orderGrandTotal({
  subtotal,
  discount = 0,
  deliveryFee = 0,
}: {
  subtotal: number
  discount?: number
  deliveryFee?: number
}) {
  const total = Math.max(0, subtotal - discount) + deliveryFee
  return { total }
}
