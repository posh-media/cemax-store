import { beforeEach, describe, expect, it } from 'vitest'
import { clearDbCache, collection } from '@/services/db'
import { authService } from '@/services/auth.service'
import { couponsService } from '@/services/coupons.service'
import { ordersService } from '@/services/orders.service'
import { productsService } from '@/services/products.service'
import { catalogService } from '@/services/catalog.service'
import type { PlaceOrderInput } from '@/types'

beforeEach(() => {
  window.localStorage.clear()
  clearDbCache()
})

const orderInput = (productId = 'p-001', quantity = 1): PlaceOrderInput => ({
  customer: { name: 'Test Buyer', email: 'buyer@test.dev', phone: '08031234567' },
  shippingAddress: {
    fullName: 'Test Buyer',
    phone: '08031234567',
    line1: '12 Admiralty Way',
    city: 'Lekki',
    state: 'Lagos',
  },
  lines: [{ productId, quantity }],
  paymentMethod: 'bachs',
  deliveryMethod: 'standard',
})

describe('products service', () => {
  it('lists only published products for the storefront', async () => {
    const all = await productsService.listAll()
    const live = await productsService.list()
    expect(live.every((product) => product.status === 'published')).toBe(true)
    expect(live.length).toBeGreaterThan(40)
    expect(all.length).toBeGreaterThanOrEqual(live.length)
  })

  it('admin create → visible on storefront, delete → gone', async () => {
    const created = await productsService.create({
      slug: 'test-gadget',
      name: 'Test Gadget',
      categoryId: 'accessories',
      price: 5000,
      images: ['/assets/products/custom-upload.svg'],
      stock: 4,
      status: 'published',
    })
    expect(await productsService.getBySlug('test-gadget')).not.toBeNull()
    await productsService.remove(created.id)
    expect(await productsService.getBySlug('test-gadget')).toBeNull()
  })
})

describe('auth service', () => {
  it('signs in the seeded admin and customer', async () => {
    const admin = await authService.signIn('admin@cemax.store', 'CemaxAdmin123!')
    expect(admin.ok && admin.user.role === 'admin').toBe(true)
    const customer = await authService.signIn('ada@example.com', 'Customer123!')
    expect(customer.ok && customer.user.role === 'customer').toBe(true)
  })

  it('rejects bad credentials', async () => {
    const result = await authService.signIn('ada@example.com', 'wrong')
    expect(result.ok).toBe(false)
  })

  it('signs up a new customer and rejects duplicates', async () => {
    const created = await authService.signUp('New User', 'new@example.com', 'Passw0rd!')
    expect(created.ok).toBe(true)
    const dup = await authService.signUp('New User', 'new@example.com', 'Passw0rd!')
    expect(dup.ok).toBe(false)
  })
})

describe('coupons service', () => {
  it('applies CEMAX10 above the minimum spend', async () => {
    const result = await couponsService.apply('cemax10', 100000)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.discount).toBe(10000)
  })

  it('rejects below minimum spend and unknown codes', async () => {
    expect((await couponsService.apply('CEMAX10', 10000)).ok).toBe(false)
    expect((await couponsService.apply('NOPE', 100000)).ok).toBe(false)
  })
})

describe('orders service', () => {
  it('creates an order with server-computed totals', async () => {
    const result = await ordersService.create(orderInput())
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const { order } = result
    const product = collection('products').find((p) => p.id === 'p-001')!
    expect(order.items[0]!.unitPrice).toBe(product.price)
    expect(order.subtotal).toBe(product.price)
    expect(order.deliveryFee).toBe(2500) // Lagos
    expect(order.total).toBe(product.price + 2500)
    expect(order.orderStatus).toBe('pending')
    expect(order.orderNumber).toMatch(/^CEX-/)
  })

  it('rejects orders above available stock', async () => {
    const result = await ordersService.create(orderInput('p-001', 999))
    expect(result.ok).toBe(false)
  })

  it('applies a coupon and tracks its usage count', async () => {
    const before = collection('coupons').find((c) => c.code === 'WELCOME5')?.usedCount ?? 0
    const result = await ordersService.create({ ...orderInput(), couponCode: 'WELCOME5' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.order.discount).toBe(5000)
    const after = collection('coupons').find((c) => c.code === 'WELCOME5')?.usedCount
    expect(after).toBe(before + 1)
  })

  it('payment success marks the order paid and reserves stock once', async () => {
    const product = collection('products').find((p) => p.id === 'p-001')!
    const stockBefore = product.stock
    const created = await ordersService.create(orderInput('p-001', 2))
    if (!created.ok) throw new Error(created.reason)

    const paid = await ordersService.applyPaymentOutcome(created.order.id, 'success', 'ref-1')
    expect(paid?.paymentStatus).toBe('paid')
    expect(paid?.orderStatus).toBe('paid')
    const after = collection('products').find((p) => p.id === 'p-001')!
    expect(after.stock).toBe(stockBefore - 2)

    // Idempotent — applying success again must not double-decrement.
    await ordersService.applyPaymentOutcome(created.order.id, 'success', 'ref-1')
    expect(collection('products').find((p) => p.id === 'p-001')!.stock).toBe(stockBefore - 2)
  })

  it('cancel after payment restores stock once', async () => {
    const stockBefore = collection('products').find((p) => p.id === 'p-001')!.stock
    const created = await ordersService.create(orderInput('p-001', 1))
    if (!created.ok) throw new Error(created.reason)
    await ordersService.applyPaymentOutcome(created.order.id, 'success', 'ref-1')

    const transition = await ordersService.updateStatus(created.order.id, 'cancelled')
    expect(transition.ok).toBe(true)
    expect(collection('products').find((p) => p.id === 'p-001')!.stock).toBe(stockBefore)
  })

  it('enforces the staff transition table', async () => {
    const created = await ordersService.create(orderInput())
    if (!created.ok) throw new Error(created.reason)
    // pending → delivered is not a legal jump
    const bad = await ordersService.updateStatus(created.order.id, 'delivered')
    expect(bad.ok).toBe(false)
    // pending → paid is never granted by staff transitions
    const noPaid = await ordersService.updateStatus(created.order.id, 'paid')
    expect(noPaid.ok).toBe(false)
  })

  it('pay-on-delivery orders skip the gateway and reserve stock immediately', async () => {
    const stockBefore = collection('products').find((p) => p.id === 'p-001')!.stock
    const result = await ordersService.create({ ...orderInput(), paymentMethod: 'pay-on-delivery' })
    if (!result.ok) throw new Error(result.reason)
    expect(result.order.orderStatus).toBe('processing')
    expect(result.order.inventoryReserved).toBe(true)
    expect(collection('products').find((p) => p.id === 'p-001')!.stock).toBe(stockBefore - 1)
    const paid = await ordersService.markPaid(result.order.id)
    expect(paid.ok).toBe(true)
  })
})

describe('catalog service', () => {
  it('banners list is priority ordered', async () => {
    const banners = await catalogService.banners.list()
    expect(banners.length).toBeGreaterThanOrEqual(3)
    for (let i = 1; i < banners.length; i += 1) {
      expect(banners[i]!.priority ?? 99).toBeGreaterThanOrEqual(banners[i - 1]!.priority ?? 99)
    }
  })
})
