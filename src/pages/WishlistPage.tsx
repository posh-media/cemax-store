import { Heart } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductGrid } from '@/components/product/ProductGrid'
import { EmptyState, PageLoader } from '@/components/ui/States'
import { useWishlist } from '@/context/wishlist-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Product } from '@/types'

export default function WishlistPage() {
  usePageMeta('Wishlist')
  const { ids } = useWishlist()
  const [products, setProducts] = useState<Product[] | null>(null)

  useEffect(() => {
    const load = () => productsService.getByIds(ids).then(setProducts)
    load()
    return onDbChange(load)
  }, [ids])

  if (products === null) return <PageLoader label="Loading wishlist" />

  return (
    <div className="container-page py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-ink">Wishlist</h1>
      <p className="mb-6 text-sm text-muted">{products.length} saved item{products.length === 1 ? '' : 's'}</p>
      {products.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-7" aria-hidden />}
          title="Nothing saved yet"
          body="Tap the heart on any product to keep it here."
          action={
            <Link to="/shop" className="btn-primary mt-2 h-10 px-4 text-sm">
              Browse products
            </Link>
          }
        />
      ) : (
        <ProductGrid products={products} />
      )}
    </div>
  )
}
