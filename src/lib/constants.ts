/**
 * Shared domain constants for Cemax.
 * Pure TypeScript — safe to import from anywhere.
 */

export const APP_NAME = 'Cemax'
export const STORE_NAME = 'Cyrilstopher Emax Stores'
export const STORE_DOMAIN = 'cemax.store'

/** Order reference prefix, e.g. CEX-260322-K7QX9. */
export const ORDER_NUMBER_PREFIX = 'CEX'

/** Prices are whole Naira amounts; gateways convert to kobo at the edge. */
export const CURRENCY = {
  code: 'NGN',
  locale: 'en-NG',
  symbol: '₦',
} as const

export const PAGINATION = {
  productsPerPage: 12,
  ordersPerPage: 20,
  reviewsPerPage: 10,
} as const

export const STOCK_STATUS = [
  'in_stock',
  'low_stock',
  'out_of_stock',
  'preorder',
] as const

export type StockStatus = (typeof STOCK_STATUS)[number]

export const LOW_STOCK_THRESHOLD = 5

export const USER_ROLES = ['customer', 'admin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const USER_STATUS = ['active', 'suspended'] as const
export type UserStatus = (typeof USER_STATUS)[number]

export const ORDER_STATUS = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const

export type OrderStatus = (typeof ORDER_STATUS)[number]

/** Statuses a staff member may move an order to. */
export const STAFF_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['cancelled'],
  paid: ['processing', 'shipped', 'cancelled', 'refunded'],
  processing: ['shipped', 'delivered', 'cancelled', 'refunded'],
  shipped: ['delivered', 'cancelled'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

export const PAYMENT_STATUS = [
  'pending',
  'processing',
  'paid',
  'failed',
  'cancelled',
  'refunded',
] as const

export type PaymentStatus = (typeof PAYMENT_STATUS)[number]

/** Payment methods offered at checkout. */
export const PAYMENT_METHODS = ['bachs', 'pay-on-delivery'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_GATEWAYS = ['bachs', 'pod', 'none'] as const
export type PaymentGateway = (typeof PAYMENT_GATEWAYS)[number]

/** Timeline event codes stored on orders. */
export const ORDER_TIMELINE_EVENTS = [
  'order_created',
  'payment_pending',
  'payment_successful',
  'payment_failed',
  'payment_cancelled',
  'order_confirmed',
  'preparing_shipment',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const

export type OrderTimelineEvent = (typeof ORDER_TIMELINE_EVENTS)[number]

export const COUPON_DISCOUNT_TYPES = ['percentage', 'fixed'] as const
export type CouponDiscountType = (typeof COUPON_DISCOUNT_TYPES)[number]

export const PRODUCT_STATUSES = ['published', 'draft'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

/** Derive stockStatus from a numeric stock count. */
export function stockStatusFromCount(
  stock: number | undefined | null,
): StockStatus {
  if (stock == null || stock <= 0) return 'out_of_stock'
  if (stock <= LOW_STOCK_THRESHOLD) return 'low_stock'
  return 'in_stock'
}
