import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductGrid } from '@/components/product/ProductGrid'
import { EmptyState } from '@/components/ui/States'
import { usePageMeta } from '@/hooks/usePageMeta'
import { PAGINATION } from '@/lib/constants'
import { categoryName } from '@/data/categories'
import {
  countActiveFilters,
  defaultFilters,
  filterProducts,
  sortOptions,
  type ProductFilters,
  type SortOption,
} from '@/lib/productFilters'
import { catalogService } from '@/services/catalog.service'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Brand, Product } from '@/types'

const PER_PAGE = PAGINATION.productsPerPage

export default function ShopPage() {
  usePageMeta('Shop', 'Browse phones, laptops, audio and gadgets at Cemax.')
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [page, setPage] = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filters: ProductFilters = useMemo(
    () => ({
      ...defaultFilters,
      query: searchParams.get('q') ?? '',
      categoryId: searchParams.get('category') || null,
      brandIds: searchParams.getAll('brand'),
      sort: (searchParams.get('sort') as SortOption) || 'popular',
      onSaleOnly: searchParams.get('sale') === '1',
      minPrice: searchParams.get('min') ? Number(searchParams.get('min')) : null,
      maxPrice: searchParams.get('max') ? Number(searchParams.get('max')) : null,
      inStockOnly: searchParams.get('instock') === '1',
    }),
    [searchParams],
  )

  const update = (patch: Record<string, string | string[] | null | undefined>) => {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(patch)) {
      next.delete(key)
      if (value === null || value === undefined || value === '') continue
      if (Array.isArray(value)) value.forEach((entry) => next.append(key, entry))
      else next.set(key, value)
    }
    setPage(1)
    setSearchParams(next, { replace: true })
  }

  useEffect(() => {
    const load = () => {
      productsService.list().then(setProducts)
      catalogService.brands.list().then(setBrands)
      catalogService.categories.listActive().then(setCategories)
    }
    load()
    return onDbChange(load)
  }, [])

  const filtered = useMemo(() => filterProducts(products ?? [], filters), [products, filters])
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const activeFilters = countActiveFilters(filters)
  const maxCataloguePrice = Math.max(1000000, ...(products ?? []).map((p) => p.price))

  const toggleBrand = (id: string) => {
    const next = filters.brandIds.includes(id)
      ? filters.brandIds.filter((entry) => entry !== id)
      : [...filters.brandIds, id]
    update({ brand: next })
  }

  const FilterPanel = (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Category</h3>
        <select
          value={filters.categoryId ?? ''}
          onChange={(event) => update({ category: event.target.value || null })}
          className="field h-10"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Brand</h3>
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {brands.map((brand) => (
            <label key={brand.id} className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="checkbox"
                checked={filters.brandIds.includes(brand.id)}
                onChange={() => toggleBrand(brand.id)}
              />
              {brand.name}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Price (₦)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={maxCataloguePrice}
            placeholder="Min"
            value={filters.minPrice ?? ''}
            onChange={(event) => update({ min: event.target.value || null })}
            className="field h-10"
            aria-label="Minimum price"
          />
          <span className="text-muted">–</span>
          <input
            type="number"
            min={0}
            max={maxCataloguePrice}
            placeholder="Max"
            value={filters.maxPrice ?? ''}
            onChange={(event) => update({ max: event.target.value || null })}
            className="field h-10"
            aria-label="Maximum price"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="checkbox"
            checked={filters.inStockOnly}
            onChange={(event) => update({ instock: event.target.checked ? '1' : null })}
          />
          In stock only
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="checkbox"
            checked={filters.onSaleOnly}
            onChange={(event) => update({ sale: event.target.checked ? '1' : null })}
          />
          On sale only
        </label>
      </div>

      {activeFilters > 0 && (
        <button
          type="button"
          onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
          className="flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          <X className="size-4" aria-hidden /> Clear all filters
        </button>
      )}
    </div>
  )

  return (
    <div className="container-page py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">
            {filters.categoryId ? categoryName(filters.categoryId) : filters.query ? `“${filters.query}”` : 'Shop all'}
          </h1>
          <p className="text-sm text-muted">
            {products === null ? 'Loading…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-outline h-10 px-4 text-sm lg:hidden"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            Filters{activeFilters > 0 ? ` (${activeFilters})` : ''}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden text-muted sm:inline">Sort</span>
            <select
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value })}
              className="field h-10 w-auto"
              aria-label="Sort products"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="card sticky top-40 p-4">{FilterPanel}</div>
        </aside>

        <div>
          {products !== null && filtered.length === 0 ? (
            <EmptyState
              title="No products match"
              body="Try removing a filter or searching for something else."
              action={
                <button type="button" className="btn-outline h-10 px-4 text-sm" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <ProductGrid products={visible} loading={products === null} skeletonCount={PER_PAGE} />
          )}

          {pages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
              <button
                type="button"
                className="grid size-9 place-items-center rounded-md border border-line disabled:opacity-40"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  aria-current={p === page ? 'page' : undefined}
                  className={
                    p === page
                      ? 'size-9 rounded-md bg-brand text-sm font-bold text-white'
                      : 'size-9 rounded-md border border-line text-sm font-medium hover:bg-canvas'
                  }
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                className="grid size-9 place-items-center rounded-md border border-line disabled:opacity-40"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[65] lg:hidden">
          <div className="absolute inset-0 bg-ink/45" onClick={() => setFiltersOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85%] animate-slide-in overflow-y-auto bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
                className="grid size-9 place-items-center rounded-md text-muted hover:bg-canvas"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  )
}
