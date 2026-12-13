import { Heart, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Rating } from '@/components/ui/Rating'
import { useCart } from '@/context/cart-context'
import { useToast } from '@/context/toast-context'
import { useWishlist } from '@/context/wishlist-context'
import { categoryName } from '@/data/categories'
import { cx, discountPercent, formatNaira } from '@/lib/format'
import { basePrice, isFlashSaleLive, wasPrice } from '@/lib/variants'
import type { Product } from '@/types'

export function ProductCard({ product }: { product: Product }) {
  const { add, setDrawerOpen } = useCart()
  const wishlist = useWishlist()
  const notify = useToast()
  const price = basePrice(product)
  const was = wasPrice(product)
  const off = discountPercent(price, was)
  const wished = wishlist.has(product.id)
  const out = product.stock <= 0
  const hasVariants = (product.variantGroups ?? []).length > 0

  const quickAdd = () => {
    if (hasVariants) return // product page picks a variant
    const change = add(product, 1)
    notify({
      message: change.limited
        ? `Only ${product.stock} in stock — cart updated.`
        : `${product.name} added to cart.`,
      tone: change.limited ? 'warning' : 'success',
      action: { label: 'View cart', to: '/cart' },
    })
    setDrawerOpen(true)
  }

  return (
    <article className="group card flex flex-col overflow-hidden transition-shadow hover:shadow-pop">
      <div className="relative">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="aspect-square w-full bg-canvas object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {off > 0 && <span className="chip bg-brand text-white">-{off}%</span>}
          {isFlashSaleLive(product) && <span className="chip bg-[#ffb020] text-ink">Flash</span>}
          {product.stock > 0 && product.stock <= 5 && (
            <span className="chip bg-ink/80 text-white">Only {product.stock} left</span>
          )}
          {out && <span className="chip bg-ink/80 text-white">Sold out</span>}
        </div>
        <button
          type="button"
          onClick={() => {
            const added = wishlist.toggle(product.id)
            notify({
              message: added ? `${product.name} saved to wishlist.` : `${product.name} removed from wishlist.`,
              tone: 'info',
            })
          }}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wished}
          className={cx(
            'absolute right-2.5 top-2.5 grid size-9 place-items-center rounded-full bg-white/95 shadow-card transition-colors',
            wished ? 'text-brand' : 'text-muted hover:text-brand',
          )}
        >
          <Heart className="size-4" fill={wished ? 'currentColor' : 'none'} aria-hidden />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {categoryName(product.categoryId)}
        </p>
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-ink hover:text-brand"
        >
          {product.name}
        </Link>
        <Rating value={product.rating ?? 0} count={product.reviewCount} />
        <div className="mt-auto flex items-baseline gap-2 pt-1">
          <span className="text-base font-extrabold text-ink">{formatNaira(price)}</span>
          {was && <span className="text-xs text-muted line-through">{formatNaira(was)}</span>}
        </div>
        {hasVariants ? (
          <Link
            to={`/product/${product.slug}`}
            className="btn-outline mt-2 h-9 text-xs"
            aria-label={`Choose options for ${product.name}`}
          >
            Choose options
          </Link>
        ) : (
          <button
            type="button"
            onClick={quickAdd}
            disabled={out}
            className="btn-primary mt-2 h-9 text-xs"
          >
            <ShoppingCart className="size-4" aria-hidden />
            {out ? 'Out of stock' : 'Add to cart'}
          </button>
        )}
      </div>
    </article>
  )
}
