import type { Product } from '@/types'
import { basePrice, isFlashSaleLive, wasPrice } from '@/lib/variants'

export type SortOption = 'popular' | 'newest' | 'price-asc' | 'price-desc'

export const sortOptions: Array<{ value: SortOption; label: string }> = [
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
]

export interface ProductFilters {
  query: string
  categoryId: string | null
  brandIds: string[]
  minPrice: number | null
  maxPrice: number | null
  inStockOnly: boolean
  onSaleOnly: boolean
  sort: SortOption
}

export const defaultFilters: ProductFilters = {
  query: '',
  categoryId: null,
  brandIds: [],
  minPrice: null,
  maxPrice: null,
  inStockOnly: false,
  onSaleOnly: false,
  sort: 'popular',
}

export const isOnSale = (product: Product) =>
  wasPrice(product) != null || isFlashSaleLive(product)

function matchesQuery(product: Product, query: string) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const haystack = [
    product.name,
    product.summary,
    product.description,
    product.sku,
    product.categoryId.replace(/-/g, ' '),
    ...(product.tags ?? []),
  ]
    .join(' ')
    .toLowerCase()
  return terms.every((term) => haystack.includes(term))
}

const comparators: Record<SortOption, (a: Product, b: Product) => number> = {
  popular: (a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0),
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  'price-asc': (a, b) => basePrice(a) - basePrice(b),
  'price-desc': (a, b) => basePrice(b) - basePrice(a),
}

export function filterProducts(products: Product[], filters: ProductFilters): Product[] {
  const brands = new Set(filters.brandIds)
  return products
    .filter(
      (product) =>
        matchesQuery(product, filters.query) &&
        (!filters.categoryId || product.categoryId === filters.categoryId) &&
        (brands.size === 0 || (product.brandId != null && brands.has(product.brandId))) &&
        (filters.minPrice === null || basePrice(product) >= filters.minPrice) &&
        (filters.maxPrice === null || basePrice(product) <= filters.maxPrice) &&
        (!filters.inStockOnly || product.stock > 0) &&
        (!filters.onSaleOnly || isOnSale(product)),
    )
    .sort(comparators[filters.sort])
}

export function countActiveFilters(filters: ProductFilters) {
  return [
    filters.query.trim() !== '',
    filters.categoryId !== null,
    filters.brandIds.length > 0,
    filters.minPrice !== null || filters.maxPrice !== null,
    filters.inStockOnly,
    filters.onSaleOnly,
  ].filter(Boolean).length
}

/** Typeahead suggestions: product names matching the query, ranked by reviews. */
export function searchSuggestions(products: Product[], query: string, limit = 6): Product[] {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  return products
    .filter(
      (product) =>
        product.status === 'published' &&
        (product.name.toLowerCase().includes(q) ||
          product.brandId?.includes(q) ||
          product.categoryId.replace(/-/g, ' ').includes(q) ||
          (product.tags ?? []).some((tag) => tag.includes(q))),
    )
    .sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
    .slice(0, limit)
}
