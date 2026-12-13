import { ProductCard } from '@/components/product/ProductCard'
import { EmptyState } from '@/components/ui/States'
import type { Product } from '@/types'
import { PackageSearch } from 'lucide-react'
import type { ReactNode } from 'react'

export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
  empty,
}: {
  products: Product[]
  loading?: boolean
  skeletonCount?: number
  empty?: ReactNode
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <div key={i} className="card overflow-hidden">
            <div className="skeleton aspect-square w-full rounded-none" />
            <div className="space-y-2 p-3.5">
              <div className="skeleton h-3 w-1/2" />
              <div className="skeleton h-4 w-full" />
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-8 w-full" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (products.length === 0) {
    return (
      <>
        {empty ?? (
          <EmptyState
            icon={<PackageSearch className="size-7" aria-hidden />}
            title="No products found"
            body="Try a different search term or clear the filters."
          />
        )}
      </>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
