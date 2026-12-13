import { describe, expect, it } from 'vitest'
import { defaultFilters, filterProducts, searchSuggestions } from '@/lib/productFilters'
import { emptyCheckoutValues, validateCheckout, validateField } from '@/lib/checkoutValidation'
import type { Product } from '@/types'

const product = (id: string, overrides: Partial<Product> = {}): Product => ({
  id,
  slug: id,
  name: `Product ${id}`,
  categoryId: 'smartphones',
  brandId: 'apple',
  price: 100000,
  images: ['/x.svg'],
  stock: 10,
  rating: 4,
  reviewCount: 10,
  status: 'published',
  createdAt: '2026-01-01T00:00:00Z',
  ...overrides,
})

const catalogue = [
  product('a', { name: 'Apple iPhone 15', brandId: 'apple', price: 900000, reviewCount: 200 }),
  product('b', { name: 'Samsung Galaxy A55', brandId: 'samsung', price: 450000, reviewCount: 90 }),
  product('c', { name: 'Oraimo FreePods', brandId: 'oraimo', categoryId: 'audio', price: 25000, stock: 0 }),
  product('d', { name: 'Tecno Spark', brandId: 'tecno', price: 120000, originalPrice: 150000 }),
]

describe('productFilters', () => {
  it('filters by search query across name and category', () => {
    const result = filterProducts(catalogue, { ...defaultFilters, query: 'iphone' })
    expect(result.map((p) => p.id)).toEqual(['a'])
    const byCategory = filterProducts(catalogue, { ...defaultFilters, query: 'audio' })
    expect(byCategory.map((p) => p.id)).toEqual(['c'])
  })

  it('filters by brand, price range, stock and sale', () => {
    expect(
      filterProducts(catalogue, { ...defaultFilters, brandIds: ['samsung'] }).map((p) => p.id),
    ).toEqual(['b'])
    expect(
      filterProducts(catalogue, { ...defaultFilters, minPrice: 100000, maxPrice: 500000 }).map((p) => p.id),
    ).toEqual(['b', 'd'])
    expect(filterProducts(catalogue, { ...defaultFilters, inStockOnly: true }).map((p) => p.id)).toEqual([
      'a',
      'b',
      'd',
    ])
    expect(filterProducts(catalogue, { ...defaultFilters, onSaleOnly: true }).map((p) => p.id)).toEqual([
      'd',
    ])
  })

  it('sorts by price and popularity', () => {
    const asc = filterProducts(catalogue, { ...defaultFilters, sort: 'price-asc' }).map((p) => p.id)
    expect(asc[0]).toBe('c')
    expect(asc.at(-1)).toBe('a')
    const pop = filterProducts(catalogue, { ...defaultFilters, sort: 'popular' })
    expect(pop[0]!.id).toBe('a')
  })

  it('returns search suggestions for names', () => {
    const suggestions = searchSuggestions(catalogue, 'gal')
    expect(suggestions.map((p) => p.id)).toEqual(['b'])
    expect(searchSuggestions(catalogue, 'x')).toEqual([])
  })
})

describe('checkoutValidation', () => {
  const valid = {
    ...emptyCheckoutValues,
    fullName: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '08031234567',
    address: '12 Admiralty Way',
    city: 'Lekki',
    state: 'Lagos',
    lga: 'Eti-Osa',
  }

  it('accepts a complete form', () => {
    expect(validateCheckout(valid)).toEqual({})
  })

  it('requires an LGA for listed states and a city otherwise', () => {
    expect(validateField('lga', { ...valid, lga: '' })).toBeTruthy()
    expect(validateField('lga', { ...valid, state: '', lga: '' })).toBeUndefined()
    expect(validateField('city', { ...valid, city: '' })).toBeUndefined()
    expect(validateField('city', { ...valid, state: '', city: '' })).toBeTruthy()
  })

  it('validates Nigerian phone formats', () => {
    expect(validateField('phone', { ...valid, phone: '08031234567' })).toBeUndefined()
    expect(validateField('phone', { ...valid, phone: '+2348031234567' })).toBeUndefined()
    expect(validateField('phone', { ...valid, phone: '2348031234567' })).toBeUndefined()
    expect(validateField('phone', { ...valid, phone: '0803123' })).toBeTruthy()
    expect(validateField('phone', { ...valid, phone: '03031234567' })).toBeTruthy()
  })

  it('requires delivery address except for pickup', () => {
    const noAddress = { ...valid, address: '', city: '', state: '' }
    expect(Object.keys(validateCheckout(noAddress))).toEqual(
      expect.arrayContaining(['address', 'city', 'state']),
    )
    expect(validateCheckout({ ...noAddress, deliveryMethod: 'pickup' })).toEqual({})
  })

  it('rejects bad email and short names', () => {
    const errors = validateCheckout({ ...valid, email: 'not-an-email', fullName: 'Ab' })
    expect(errors.email).toBeTruthy()
    expect(errors.fullName).toBeTruthy()
  })
})
