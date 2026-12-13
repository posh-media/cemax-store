import {
  ChevronRight,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProductCard } from '@/components/product/ProductCard'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { Rating } from '@/components/ui/Rating'
import { EmptyState, PageLoader } from '@/components/ui/States'
import { useCart } from '@/context/cart-context'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { useWishlist } from '@/context/wishlist-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { categoryName } from '@/data/categories'
import { brandName } from '@/data/brands'
import { cx, discountPercent, formatDate, formatNaira } from '@/lib/format'
import { stockStatusFromCount } from '@/lib/constants'
import { basePrice, isFlashSaleLive, resolveVariant, wasPrice } from '@/lib/variants'
import { productsService } from '@/services/products.service'
import { reviewsService } from '@/services/reviews.service'
import { useCountdown } from '@/hooks/useCountdown'
import type { Product, Review } from '@/types'

function ReviewForm({ product, onAdded }: { product: Product; onAdded(review: Review): void }) {
  const { user } = useAuth()
  const notify = useToast()
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [open, setOpen] = useState(false)

  if (!open) {
    return (
      <button type="button" className="btn-outline h-10 px-4 text-sm" onClick={() => setOpen(true)}>
        Write a review
      </button>
    )
  }

  return (
    <form
      className="card space-y-3 p-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (comment.trim().length < 10) {
          notify({ message: 'Tell us a bit more — at least 10 characters.', tone: 'warning' })
          return
        }
        setSubmitting(true)
        const review = await reviewsService.add({
          productId: product.id,
          userId: user?.id,
          userName: user?.displayName ?? 'Verified shopper',
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
        })
        setSubmitting(false)
        setOpen(false)
        onAdded(review)
        notify({ message: 'Thanks! Your review is live.', tone: 'success' })
      }}
    >
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} star${n === 1 ? '' : 's'}`}
            className="p-0.5 text-[#ffb020]"
          >
            <Star className="size-6" fill={n <= rating ? 'currentColor' : 'none'} aria-hidden />
          </button>
        ))}
      </div>
      <input
        className="field"
        placeholder="Review title (optional)"
        value={title}
        maxLength={80}
        onChange={(event) => setTitle(event.target.value)}
      />
      <textarea
        className="field min-h-24"
        placeholder="How was the product?"
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        required
      />
      <div className="flex gap-2">
        <button type="submit" className="btn-primary h-10 px-4 text-sm" disabled={submitting}>
          {submitting ? 'Posting…' : 'Post review'}
        </button>
        <button type="button" className="btn-outline h-10 px-4 text-sm" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const [product, setProduct] = useState<Product | null | undefined>(undefined)
  const [related, setRelated] = useState<Product[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [imageIndex, setImageIndex] = useState(0)
  const [selection, setSelection] = useState<Record<string, string>>({})
  const [quantity, setQuantity] = useState(1)
  const { add, setDrawerOpen } = useCart()
  const wishlist = useWishlist()
  const notify = useToast()

  usePageMeta(product?.name, product?.summary)
  const countdown = useCountdown(product?.flashSaleEndsAt)

  const [lastSlug, setLastSlug] = useState(slug)
  if (lastSlug !== slug) {
    setLastSlug(slug)
    setProduct(undefined)
    setImageIndex(0)
    setSelection({})
    setQuantity(1)
  }

  useEffect(() => {
    if (!slug) return
    productsService.getBySlug(slug).then((found) => {
      setProduct(found)
      if (found) {
        productsService.getRelated(found).then(setRelated)
        reviewsService.listByProduct(found.id).then(setReviews)
        setSelection(
          Object.fromEntries(
            (found.variantGroups ?? []).map((group) => [group.name, group.options[0]!.label]),
          ),
        )
      }
    })
  }, [slug])

  const variant = useMemo(
    () => (product ? resolveVariant(product, selection) : undefined),
    [product, selection],
  )

  if (product === undefined) return <PageLoader label="Loading product" />
  if (product === null) {
    return (
      <div className="container-page py-10">
        <EmptyState
          title="Product not found"
          body="It may have been removed or the link is wrong."
          action={
            <Link to="/shop" className="btn-primary mt-2 h-10 px-4 text-sm">
              Back to shop
            </Link>
          }
        />
      </div>
    )
  }

  const groups = product.variantGroups ?? []
  const unitPrice = variant?.unitPrice ?? basePrice(product)
  const was = wasPrice(product)
  const off = discountPercent(unitPrice, was)
  const out = product.stock <= 0
  const flash = isFlashSaleLive(product)
  const wished = wishlist.has(product.id)
  const stockStatus = stockStatusFromCount(product.stock)

  const addToCart = (go = false) => {
    const change = add(product, quantity, variant?.key)
    notify({
      message: change.limited
        ? `Only ${product.stock} in stock — quantity adjusted.`
        : `${product.name}${variant ? ` (${variant.label})` : ''} added to cart.`,
      tone: change.limited ? 'warning' : 'success',
    })
    if (go) {
      // handled by Link for buy-now
    } else {
      setDrawerOpen(true)
    }
  }

  return (
    <div className="container-page py-6">
      {/* Breadcrumbs */}
      <nav className="mb-4 flex items-center gap-1 text-sm text-muted" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link to="/shop" className="hover:text-ink">Shop</Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link to={`/shop?category=${product.categoryId}`} className="hover:text-ink">
          {categoryName(product.categoryId)}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="card relative overflow-hidden">
            <img
              src={product.images[imageIndex] ?? product.images[0]}
              alt={product.name}
              className="aspect-square w-full bg-canvas object-cover"
            />
            {off > 0 && <span className="chip absolute left-3 top-3 bg-brand text-white">-{off}%</span>}
            {flash && <span className="chip absolute left-3 top-10 bg-[#ffb020] text-ink">Flash sale</span>}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(i)}
                  aria-label={`View image ${i + 1}`}
                  className={cx(
                    'size-16 overflow-hidden rounded-md border-2 bg-canvas',
                    i === imageIndex ? 'border-brand' : 'border-line',
                  )}
                >
                  <img src={src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {brandName(product.brandId)} · SKU {product.sku ?? product.id}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink sm:text-3xl">{product.name}</h1>
          <div className="mt-2 flex items-center gap-3">
            <Rating value={product.rating ?? 0} count={product.reviewCount} size="md" />
            <a href="#reviews" className="text-sm text-brand hover:underline">
              {reviews.length} review{reviews.length === 1 ? '' : 's'}
            </a>
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-ink">{formatNaira(unitPrice)}</span>
            {was && <span className="text-lg text-muted line-through">{formatNaira(was)}</span>}
            {off > 0 && <span className="chip bg-tint text-brand">Save {off}%</span>}
          </div>

          {flash && !countdown.expired && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-brand">
              <Zap className="size-4" aria-hidden />
              Flash sale ends in{' '}
              {countdown.days > 0 && `${countdown.days}d `}
              {String(countdown.hours).padStart(2, '0')}:{String(countdown.minutes).padStart(2, '0')}:
              {String(countdown.seconds).padStart(2, '0')}
            </p>
          )}

          <p className="mt-3 text-sm leading-relaxed text-muted">{product.summary}</p>

          {/* Variants */}
          {groups.map((group) => (
            <div key={group.name} className="mt-5">
              <p className="mb-2 text-sm font-semibold text-ink">
                {group.name}: <span className="text-muted">{selection[group.name]}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setSelection((s) => ({ ...s, [group.name]: option.label }))}
                    aria-pressed={selection[group.name] === option.label}
                    className={cx(
                      'rounded-control border px-3.5 py-2 text-sm font-medium transition-colors',
                      selection[group.name] === option.label
                        ? 'border-brand bg-tint text-brand'
                        : 'border-line bg-white text-ink hover:border-ink/40',
                    )}
                  >
                    {option.label}
                    {option.priceDelta ? ` (+${formatNaira(option.priceDelta)})` : ''}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Stock + quantity + actions */}
          <p className={cx('mt-5 text-sm font-semibold', out ? 'text-error' : product.stock <= 5 ? 'text-[#b07600]' : 'text-success')}>
            {stockStatus === 'out_of_stock'
              ? 'Out of stock'
              : stockStatus === 'low_stock'
                ? `Low stock — only ${product.stock} left`
                : 'In stock'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <QuantityStepper value={quantity} max={product.stock} onChange={setQuantity} />
            <button type="button" onClick={() => addToCart()} disabled={out} className="btn-primary flex-1 min-w-40">
              <ShoppingCart className="size-4" aria-hidden /> Add to cart
            </button>
            <button
              type="button"
              onClick={() => {
                wishlist.toggle(product.id)
                notify({ message: wished ? 'Removed from wishlist.' : 'Saved to wishlist.', tone: 'info' })
              }}
              aria-pressed={wished}
              aria-label="Toggle wishlist"
              className={cx(
                'grid size-11 place-items-center rounded-control border',
                wished ? 'border-brand bg-tint text-brand' : 'border-line text-muted hover:text-brand',
              )}
            >
              <Heart className="size-5" fill={wished ? 'currentColor' : 'none'} aria-hidden />
            </button>
          </div>
          <Link
            to="/checkout"
            onClick={() => !out && add(product, quantity, variant?.key)}
            className={cx('btn-outline mt-2.5 w-full', out && 'pointer-events-none opacity-50')}
            aria-disabled={out}
          >
            Buy now
          </Link>

          <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-muted">
            <li className="flex items-center gap-2">
              <Truck className="size-4 shrink-0 text-brand" aria-hidden />
              Nationwide delivery — Lagos ₦2,500, other states from ₦3,000
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
              100% genuine product with warranty
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="size-4 shrink-0 text-brand" aria-hidden />
              7-day return if faulty or not as described
            </li>
          </ul>
        </div>
      </div>

      {/* Specs + description + reviews */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {product.description && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-ink">Description</h2>
              <p className="text-sm leading-relaxed text-muted">{product.description}</p>
            </section>
          )}
          {(product.specifications ?? []).length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold text-ink">Specifications</h2>
              <dl className="card divide-y divide-line overflow-hidden">
                {product.specifications!.map((specification) => (
                  <div key={specification.label} className="grid grid-cols-[140px_1fr] px-4 py-3 text-sm sm:grid-cols-[200px_1fr]">
                    <dt className="font-medium text-muted">{specification.label}</dt>
                    <dd className="text-ink">{specification.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <section id="reviews">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                Reviews {reviews.length > 0 && `(${reviews.length})`}
              </h2>
              <ReviewForm product={product} onAdded={(review) => setReviews((r) => [review, ...r])} />
            </div>
            {reviews.length === 0 ? (
              <EmptyState title="No reviews yet" body="Be the first to share your experience." />
            ) : (
              <ul className="space-y-3">
                {reviews.map((review) => (
                  <li key={review.id} className="card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <Rating value={review.rating} />
                      <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
                    </div>
                    {review.title && <p className="mt-2 text-sm font-bold text-ink">{review.title}</p>}
                    <p className="mt-1 text-sm text-muted">{review.comment}</p>
                    <p className="mt-2 text-xs font-medium text-muted">— {review.userName}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-ink">You may also like</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
