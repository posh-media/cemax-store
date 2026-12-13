import { collection, getSettings, mutate, respond } from '@/services/db'
import { generateId, generateOrderNumber } from '@/lib/order-number'
import { deliveryFeeForMethod, deliveryMethodInfo } from '@/lib/delivery'
import { validateCoupon } from '@/lib/coupons'
import { appendTimeline, timelineEntry } from '@/lib/timeline'
import { STAFF_ORDER_TRANSITIONS, type OrderStatus } from '@/lib/constants'
import { unitPriceFor, variantFromKey } from '@/lib/variants'
import type { Order, OrderItem, PlaceOrderInput } from '@/types'

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; reason: string }

/**
 * Order repository. `create` re-prices every line from the product
 * collection (never trusts client totals) — the same discipline the
 * Firestore version will enforce in a transaction/Cloud Function.
 */
export const ordersService = {
  create(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const db = collection('products')
    const settings = getSettings()

    if (input.lines.length === 0) {
      return respond({ ok: false, reason: 'Your cart is empty.' } as PlaceOrderResult, 200)
    }

    const items: OrderItem[] = []
    let subtotal = 0
    for (const line of input.lines) {
      const product = db.find((candidate) => candidate.id === line.productId)
      if (!product || product.status !== 'published') {
        return respond({ ok: false, reason: 'An item in your cart is no longer available.' })
      }
      if (line.quantity < 1 || product.stock < line.quantity) {
        return respond({
          ok: false,
          reason: `"${product.name}" doesn't have enough stock.`,
        })
      }
      const variant = line.variantKey ? variantFromKey(product, line.variantKey) : undefined
      const unitPrice = variant?.unitPrice ?? unitPriceFor(product, line.variantKey)
      items.push({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.images[0],
        variantLabel: variant?.label,
        unitPrice,
        quantity: line.quantity,
        lineTotal: unitPrice * line.quantity,
      })
      subtotal += unitPrice * line.quantity
    }

    let discount = 0
    const couponCode = input.couponCode?.trim().toUpperCase()
    if (couponCode) {
      const coupon = collection('coupons').find((entry) => entry.code === couponCode)
      const result = validateCoupon(coupon, subtotal)
      if (!result.ok) return respond({ ok: false, reason: result.reason })
      discount = result.discount
    }

    const deliveryFee = deliveryFeeForMethod(
      subtotal - discount,
      input.deliveryMethod,
      input.shippingAddress?.state,
      settings,
    )
    const total = Math.max(0, subtotal - discount) + deliveryFee
    const now = new Date()
    const isPod = input.paymentMethod === 'pay-on-delivery'

    const order: Order = {
      id: generateId('ord'),
      orderNumber: generateOrderNumber(now),
      userId: input.customer.userId ?? `guest_${generateId('g').slice(2)}`,
      customer: input.customer,
      items,
      subtotal,
      deliveryFee,
      discount,
      total,
      couponCode,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      paymentGateway: isPod ? 'pod' : 'bachs',
      deliveryMethod: input.deliveryMethod,
      deliveryEstimate: deliveryMethodInfo(input.deliveryMethod).estimate,
      shippingAddress: input.shippingAddress,
      orderStatus: isPod ? 'processing' : 'pending',
      notes: input.notes,
      timeline: [
        timelineEntry('order_created', now),
        isPod
          ? timelineEntry('order_confirmed', now, 'Pay on delivery — confirmed without online payment.')
          : timelineEntry('payment_pending', now),
      ],
      inventoryReserved: false,
      createdAt: now.toISOString(),
    }

    mutate((db) => {
      // POD orders are committed at creation — reserve stock immediately.
      if (isPod) {
        for (const item of items) {
          const product = db.products.find((candidate) => candidate.id === item.productId)
          if (product) product.stock = Math.max(0, product.stock - item.quantity)
        }
        order.inventoryReserved = true
      }
      if (couponCode) {
        const coupon = db.coupons.find((entry) => entry.code === couponCode)
        if (coupon) coupon.usedCount = (coupon.usedCount ?? 0) + 1
      }
      db.orders.unshift(order)
    })

    return respond({ ok: true, order: { ...order } }, 350)
  },

  /**
   * Apply a gateway outcome to an order. Called by the payment callback
   * after `verifyPayment`; idempotent through `inventoryReserved`.
   */
  applyPaymentOutcome(
    orderId: string,
    outcome: 'success' | 'failed' | 'cancelled',
    reference?: string,
  ): Promise<Order | null> {
    let updated: Order | null = null
    mutate((db) => {
      const order = db.orders.find((entry) => entry.id === orderId)
      if (!order) return
      order.updatedAt = new Date().toISOString()
      if (reference) order.paymentReference = reference

      if (outcome === 'success') {
        order.paymentStatus = 'paid'
        order.paidAt = order.updatedAt
        if (order.orderStatus === 'pending') order.orderStatus = 'paid'
        order.timeline = appendTimeline(order.timeline, 'payment_successful')
        order.timeline = appendTimeline(order.timeline, 'order_confirmed')
        if (!order.inventoryReserved) {
          for (const item of order.items) {
            const product = db.products.find((candidate) => candidate.id === item.productId)
            if (product) product.stock = Math.max(0, product.stock - item.quantity)
          }
          order.inventoryReserved = true
        }
      } else if (outcome === 'failed') {
        order.paymentStatus = 'failed'
        order.timeline = appendTimeline(order.timeline, 'payment_failed')
      } else {
        order.paymentStatus = 'cancelled'
        order.timeline = appendTimeline(order.timeline, 'payment_cancelled')
      }
      updated = { ...order }
    })
    return respond(updated)
  },

  list(): Promise<Order[]> {
    return respond([...collection('orders')])
  },

  listByUser(userId: string): Promise<Order[]> {
    return respond(collection('orders').filter((order) => order.userId === userId))
  },

  getById(id: string): Promise<Order | null> {
    return respond(collection('orders').find((order) => order.id === id) ?? null)
  },

  getByOrderNumber(orderNumber: string): Promise<Order | null> {
    return respond(
      collection('orders').find((order) => order.orderNumber === orderNumber) ?? null,
    )
  },

  /** Staff status transition — validated against STAFF_ORDER_TRANSITIONS. */
  updateStatus(id: string, next: OrderStatus): Promise<{ ok: boolean; reason?: string }> {
    let result: { ok: boolean; reason?: string } = { ok: false, reason: 'Order not found.' }
    mutate((db) => {
      const order = db.orders.find((entry) => entry.id === id)
      if (!order) return
      const allowed = STAFF_ORDER_TRANSITIONS[order.orderStatus] ?? []
      if (!allowed.includes(next)) {
        result = { ok: false, reason: `Cannot move "${order.orderStatus}" orders to "${next}".` }
        return
      }
      const now = new Date().toISOString()
      order.orderStatus = next
      order.updatedAt = now
      if (next === 'shipped') order.shippedAt = now
      if (next === 'delivered') order.deliveredAt = now
      if (next === 'cancelled' || next === 'refunded') order.cancelledAt = now
      if (next === 'refunded') order.paymentStatus = 'refunded'

      const event =
        next === 'processing'
          ? 'preparing_shipment'
          : next === 'paid'
            ? 'order_confirmed'
            : next
      order.timeline = appendTimeline(order.timeline, event)

      // Restore stock once when a paid order is cancelled/refunded.
      if ((next === 'cancelled' || next === 'refunded') && order.inventoryReserved && !order.inventoryRestored) {
        for (const item of order.items) {
          const product = db.products.find((candidate) => candidate.id === item.productId)
          if (product) product.stock += item.quantity
        }
        order.inventoryRestored = true
      }
      result = { ok: true }
    })
    return respond(result)
  },

  /** Mark a pay-on-delivery order as paid on collection/delivery. */
  markPaid(id: string): Promise<{ ok: boolean; reason?: string }> {
    let result: { ok: boolean; reason?: string } = { ok: false, reason: 'Order not found.' }
    mutate((db) => {
      const order = db.orders.find((entry) => entry.id === id)
      if (!order) return
      if (order.paymentStatus === 'paid') {
        result = { ok: false, reason: 'Order is already marked as paid.' }
        return
      }
      order.paymentStatus = 'paid'
      order.paidAt = new Date().toISOString()
      order.updatedAt = order.paidAt
      order.timeline = appendTimeline(order.timeline, 'payment_successful')
      result = { ok: true }
    })
    return respond(result)
  },

  /** Staff-only internal note on an order. */
  updateNote(id: string, note: string): Promise<void> {
    mutate((db) => {
      const order = db.orders.find((entry) => entry.id === id)
      if (order) {
        order.notes = note
        order.updatedAt = new Date().toISOString()
      }
    })
    return respond(undefined)
  },
}
