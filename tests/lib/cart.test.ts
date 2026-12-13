import { describe, expect, it } from 'vitest'
import { addItem, countItems, removeItem, setItemQuantity, toCartLines } from '@/lib/cart'
import { buildVariantKey, resolveVariant, unitPriceFor } from '@/lib/variants'
import type { Product } from '@/types'

const phone = (overrides: Partial<Product> = {}): Product => ({
  id: 'p-test',
  slug: 'test-phone',
  name: 'Test Phone',
  categoryId: 'smartphones',
  price: 100000,
  images: ['/x.svg'],
  stock: 5,
  status: 'published',
  createdAt: '2026-01-01T00:00:00Z',
  variantGroups: [
    {
      name: 'Storage',
      options: [
        { label: '128GB', priceDelta: 0 },
        { label: '256GB', priceDelta: 30000 },
      ],
    },
    { name: 'Colour', options: [{ label: 'Black' }, { label: 'Blue' }] },
  ],
  ...overrides,
})

describe('variants', () => {
  it('resolves a selection into a priced variant', () => {
    const product = phone()
    const variant = resolveVariant(product, { Storage: '256GB', Colour: 'Blue' })
    expect(variant?.unitPrice).toBe(130000)
    expect(variant?.label).toBe('256GB · Blue')
    expect(variant?.key).toBe('Storage=256GB|Colour=Blue')
  })

  it('defaults missing groups to their first option', () => {
    const product = phone()
    expect(buildVariantKey(product, {})).toBe('Storage=128GB|Colour=Black')
    expect(unitPriceFor(product)).toBe(100000)
    expect(unitPriceFor(product, 'Storage=256GB|Colour=Black')).toBe(130000)
  })
})

describe('cart', () => {
  it('keys lines by product + variant', () => {
    const product = phone()
    const v128 = buildVariantKey(product, { Storage: '128GB' })
    const v256 = buildVariantKey(product, { Storage: '256GB' })

    let { items } = addItem([], product, 1, v128)
    items = addItem(items, product, 1, v256).items
    items = addItem(items, product, 2, v128).items

    expect(items).toHaveLength(2)
    expect(countItems(items)).toBe(4)
    expect(items.find((i) => i.variantKey === v128)?.quantity).toBe(3)
  })

  it('clamps quantity at stock', () => {
    const product = phone({ stock: 3 })
    const change = addItem([], product, 10)
    expect(change.quantity).toBe(3)
    expect(change.limited).toBe(true)
    expect(change.items[0]?.quantity).toBe(3)
  })

  it('updates and removes lines', () => {
    const product = phone()
    let { items } = addItem([], product, 2)
    items = setItemQuantity(items, product, 4).items
    expect(items[0]?.quantity).toBe(4)
    items = setItemQuantity(items, product, 0).items
    expect(items).toHaveLength(0)

    items = addItem([], product, 1).items
    items = removeItem(items, product.id)
    expect(items).toHaveLength(0)
  })

  it('computes line totals with variant pricing', () => {
    const product = phone()
    const v256 = buildVariantKey(product, { Storage: '256GB' })
    const { items } = addItem([], product, 2, v256)
    const lines = toCartLines(items, { [product.id]: product })
    expect(lines).toHaveLength(1)
    expect(lines[0]!.unitPrice).toBe(130000)
    expect(lines[0]!.lineTotal).toBe(260000)
    expect(lines[0]!.variant?.label).toBe('256GB · Black')
  })
})
