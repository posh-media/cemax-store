import type {
  CouponDiscountType,
  OrderStatus,
  OrderTimelineEvent,
  PaymentGateway,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  StockStatus,
  UserRole,
  UserStatus,
} from '@/lib/constants'

export type {
  CouponDiscountType,
  OrderStatus,
  OrderTimelineEvent,
  PaymentGateway,
  PaymentMethod,
  PaymentStatus,
  ProductStatus,
  StockStatus,
  UserRole,
  UserStatus,
}

/** ISO-8601 strings everywhere — trivially mappable to Firestore Timestamps. */
export type ISODateString = string

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export interface Category {
  id: string
  slug: string
  name: string
  description?: string
  image?: string
  /** Lucide icon name used for nav/category tiles. */
  icon?: string
  priority?: number
  active?: boolean
}

export interface Brand {
  id: string
  slug: string
  name: string
  priority?: number
  active?: boolean
}

export interface ProductSpecification {
  label: string
  value: string
}

export interface VariantOption {
  label: string
  /** Added to the product base price when this option is selected. */
  priceDelta?: number
}

export interface VariantGroup {
  /** e.g. "Storage", "Colour", "Size". */
  name: string
  options: VariantOption[]
}

/** A concrete selection across every variant group of a product. */
export interface VariantSelection {
  /** Stable key, e.g. "Storage=256GB|Colour=Black". */
  key: string
  /** Human-readable label, e.g. "256GB · Black". */
  label: string
  unitPrice: number
}

export interface Product {
  id: string
  slug: string
  name: string
  categoryId: string
  brandId?: string
  summary?: string
  description?: string
  /** Base price in whole Naira (before variant deltas). */
  price: number
  /** Undiscounted price shown struck-through when higher than `price`. */
  originalPrice?: number
  images: string[]
  specifications?: ProductSpecification[]
  variantGroups?: VariantGroup[]
  stock: number
  sku?: string
  rating?: number
  reviewCount?: number
  featured?: boolean
  bestSeller?: boolean
  trending?: boolean
  flashSale?: boolean
  flashSalePrice?: number
  flashSaleEndsAt?: ISODateString
  /** Freeform lowercase tags for related-product ranking. */
  tags?: string[]
  status: ProductStatus
  createdAt: ISODateString
  updatedAt?: ISODateString
}

export interface Review {
  id: string
  productId: string
  userId?: string
  userName: string
  rating: number
  title?: string
  comment: string
  createdAt: ISODateString
}

export interface Banner {
  id: string
  title: string
  subtitle?: string
  /** Small text badge, e.g. "New Arrivals". */
  badge?: string
  image?: string
  ctaLabel?: string
  linkUrl?: string
  /** Hex colour used for the slide accent panel. */
  accent?: string
  priority?: number
  active?: boolean
}

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export interface Address {
  id: string
  label?: string
  fullName: string
  phone: string
  line1: string
  line2?: string
  city: string
  /** Nigerian state name. */
  state: string
  /** Local Government Area where known. */
  lga?: string
  isDefault?: boolean
}

/**
 * User record. `password` exists ONLY because this MVP has no real backend —
 * it is never sent anywhere. Firebase Auth replaces this field entirely;
 * see docs/FIREBASE_MIGRATION.md.
 */
export interface User {
  id: string
  email: string
  displayName: string
  phone?: string
  password?: string
  role: UserRole
  status: UserStatus
  addresses?: Address[]
  createdAt: ISODateString
}

/** The session-safe user shape exposed to the app (no password). */
export type PublicUser = Omit<User, 'password'>

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

export interface CartItem {
  productId: string
  /** VariantSelection.key — undefined for variant-free products. */
  variantKey?: string
  quantity: number
}

export interface CartLine {
  product: Product
  variant?: VariantSelection
  quantity: number
  unitPrice: number
  lineTotal: number
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export interface OrderTimelineEntry {
  event: OrderTimelineEvent | string
  label: string
  description?: string | null
  at: ISODateString
}

export interface OrderItem {
  productId: string
  name: string
  slug?: string
  image?: string
  variantLabel?: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface OrderCustomer {
  userId?: string
  name: string
  email: string
  phone: string
}

export interface Order {
  id: string
  /** Customer-facing reference, e.g. `CEX-261213-K7QX9`. */
  orderNumber: string
  /** Authenticated user id or `guest_<uuid>` for guest checkouts. */
  userId: string
  customer: OrderCustomer
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  discount: number
  total: number
  couponCode?: string
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  paymentReference?: string
  paymentGateway?: PaymentGateway
  paidAt?: ISODateString
  deliveryMethod: DeliveryMethodId
  deliveryEstimate?: string
  shippingAddress?: Omit<Address, 'id' | 'isDefault' | 'label'>
  orderStatus: OrderStatus
  trackingNumber?: string
  shippedAt?: ISODateString
  deliveredAt?: ISODateString
  cancelledAt?: ISODateString
  notes?: string
  timeline?: OrderTimelineEntry[]
  /** True once stock has been decremented for this order. */
  inventoryReserved?: boolean
  /** True once stock has been restored after cancellation/refund. */
  inventoryRestored?: boolean
  createdAt: ISODateString
  updatedAt?: ISODateString
}

export interface PlaceOrderInput {
  customer: OrderCustomer
  shippingAddress?: Omit<Address, 'id' | 'isDefault' | 'label'>
  lines: Array<{
    productId: string
    variantKey?: string
    quantity: number
  }>
  paymentMethod: PaymentMethod
  deliveryMethod: DeliveryMethodId
  couponCode?: string
  notes?: string
}

// ---------------------------------------------------------------------------
// Delivery & settings
// ---------------------------------------------------------------------------

export type DeliveryMethodId = 'standard' | 'express' | 'pickup'

export interface DeliveryFees {
  defaultFee: number
  byState?: Record<string, number>
  otherStatesFee?: number
}

export interface SocialLinks {
  facebook?: string
  instagram?: string
  x?: string
  tiktok?: string
  whatsapp?: string
}

export interface AppSettings {
  storeName: string
  supportEmail: string
  supportPhone: string
  /** WhatsApp number in international format, e.g. 2348012345678. */
  whatsappNumber?: string
  social?: SocialLinks
  deliveryFees: DeliveryFees
  pickup: {
    enabled: boolean
    locationName?: string
    address?: string
    phone?: string
    instructions?: string
  }
  /** Percentage (0–100) discounted storewide during a promo; 0 = off. */
  promoText?: string
}

// ---------------------------------------------------------------------------
// Coupons
// ---------------------------------------------------------------------------

export interface Coupon {
  id: string
  /** Stored uppercase. */
  code: string
  description?: string
  discountType: CouponDiscountType
  discountValue: number
  startDate?: ISODateString
  endDate?: ISODateString
  usageLimit?: number
  usedCount?: number
  minimumPurchase?: number
  /** Cap for percentage discounts, in Naira. */
  maximumDiscount?: number
  active?: boolean
}
