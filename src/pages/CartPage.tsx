import { ArrowRight, ShoppingBag, Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { EmptyState, PageLoader } from '@/components/ui/States'
import { useCart } from '@/context/cart-context'
import { useToast } from '@/context/toast-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { formatNaira } from '@/lib/format'
import { deliveryFeeForMethod } from '@/lib/delivery'
import { couponsService } from '@/services/coupons.service'
import { getSettings } from '@/services/db'

/** Session-scoped applied coupon shared with checkout via localStorage. */
export const CART_COUPON_KEY = 'coupon'

export function readCartCoupon(): string | undefined {
  return appStoreGet(CART_COUPON_KEY)
}
function appStoreGet(key: string): string | undefined {
  return window.localStorage.getItem(`cemax:${key}`) ?? undefined
}
function appStoreSet(key: string, value?: string) {
  if (value == null) window.localStorage.removeItem(`cemax:${key}`)
  else window.localStorage.setItem(`cemax:${key}`, value)
}

export default function CartPage() {
  usePageMeta('Cart')
  const { lines, subtotal, isReady, setQuantity, remove, clear } = useCart()
  const notify = useToast()
  const [couponInput, setCouponInput] = useState(() => appStoreGet(CART_COUPON_KEY) ?? '')
  const [applied, setApplied] = useState<{ code: string; discount: number } | null>(null)
  const [checking, setChecking] = useState(false)

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    setChecking(true)
    const result = await couponsService.apply(code, subtotal)
    setChecking(false)
    if (result.ok) {
      setApplied({ code, discount: result.discount })
      appStoreSet(CART_COUPON_KEY, code)
      notify({ message: `${code} applied — you save ${formatNaira(result.discount)}.`, tone: 'success' })
    } else {
      setApplied(null)
      appStoreSet(CART_COUPON_KEY, undefined)
      notify({ message: result.reason, tone: 'error' })
    }
  }

  if (!isReady) return <PageLoader label="Loading cart" />

  if (lines.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={<ShoppingBag className="size-7" aria-hidden />}
          title="Your cart is empty"
          body="Phones, audio, laptops and more are waiting for you."
          action={
            <Link to="/shop" className="btn-primary mt-2 h-10 px-4 text-sm">
              Continue shopping
            </Link>
          }
        />
      </div>
    )
  }

  const discount = applied?.discount ?? 0
  const estimatedFee = deliveryFeeForMethod(subtotal - discount, 'standard', 'Lagos', getSettings())
  const total = Math.max(0, subtotal - discount) + estimatedFee

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-ink">Your cart</h1>
        <button
          type="button"
          onClick={() => clear()}
          className="text-sm font-medium text-muted hover:text-error"
        >
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={`${line.product.id}|${line.variant?.key ?? ''}`} className="card flex gap-4 p-4">
              <Link to={`/product/${line.product.slug}`}>
                <img
                  src={line.product.images[0]}
                  alt={line.product.name}
                  className="size-20 rounded-md border border-line bg-canvas object-cover sm:size-24"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/product/${line.product.slug}`}
                  className="line-clamp-2 text-sm font-semibold text-ink hover:text-brand sm:text-base"
                >
                  {line.product.name}
                </Link>
                {line.variant && <p className="mt-0.5 text-xs text-muted">{line.variant.label}</p>}
                <p className="mt-1 text-sm text-muted">{formatNaira(line.unitPrice)} each</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <QuantityStepper
                    value={line.quantity}
                    max={line.product.stock}
                    onChange={(next) => setQuantity(line.product, next, line.variant?.key)}
                  />
                  <span className="text-base font-extrabold text-ink">
                    {formatNaira(line.lineTotal)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  remove(line.product.id, line.variant?.key)
                  notify({ message: `${line.product.name} removed.`, tone: 'info' })
                }}
                aria-label={`Remove ${line.product.name}`}
                className="self-start p-1.5 text-muted hover:text-error"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>

        <aside className="card h-fit p-5 lg:sticky lg:top-40">
          <h2 className="text-base font-bold text-ink">Order summary</h2>

          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Tag className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                placeholder="Promo code"
                aria-label="Promo code"
                className="field h-10 pl-9"
              />
            </div>
            <button
              type="button"
              onClick={applyCoupon}
              disabled={checking || !couponInput.trim()}
              className="btn-outline h-10 px-4 text-sm"
            >
              {checking ? '…' : 'Apply'}
            </button>
          </div>
          {applied && (
            <p className="mt-2 flex items-center justify-between text-xs text-success">
              <span>
                {applied.code} applied
              </span>
              <button
                type="button"
                className="font-medium text-error hover:underline"
                onClick={() => {
                  setApplied(null)
                  appStoreSet(CART_COUPON_KEY, undefined)
                }}
              >
                Remove
              </button>
            </p>
          )}

          <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold">{formatNaira(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Discount</dt>
                <dd>-{formatNaira(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">Delivery (est. Lagos)</dt>
              <dd className="font-semibold">{formatNaira(estimatedFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2.5 text-base font-extrabold">
              <dt>Total</dt>
              <dd>{formatNaira(total)}</dd>
            </div>
          </dl>
          <p className="mt-1 text-xs text-muted">Final delivery fee is calculated at checkout.</p>

          <Link to="/checkout" className="btn-primary mt-4 w-full">
            Proceed to checkout <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link to="/shop" className="btn-outline mt-2 w-full">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  )
}
