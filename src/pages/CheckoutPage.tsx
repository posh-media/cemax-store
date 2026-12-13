import { CreditCard, HandCoins, Lock, MapPin, ShoppingBag } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { EmptyState, PageLoader, Spinner } from '@/components/ui/States'
import { useAuth } from '@/context/auth-context'
import { useCart } from '@/context/cart-context'
import { useToast } from '@/context/toast-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { DELIVERY_METHODS, deliveryFeeForMethod } from '@/lib/delivery'
import { cx, formatNaira } from '@/lib/format'
import { NIGERIAN_LGAS, NIGERIAN_STATES } from '@/lib/nigeria'
import {
  emptyCheckoutValues,
  validateCheckout,
  validateField,
  type CheckoutErrors,
  type CheckoutValues,
} from '@/lib/checkoutValidation'
import { ordersService } from '@/services/orders.service'
import { couponsService } from '@/services/coupons.service'
import { getSettings } from '@/services/db'
import { getPaymentProvider } from '@/services/payment'
import type { Coupon } from '@/types'

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-error">{error}</span>}
    </label>
  )
}

export default function CheckoutPage() {
  usePageMeta('Checkout')
  const { lines, subtotal, isReady, clear } = useCart()
  const { user } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [values, setValues] = useState<CheckoutValues>(() => ({
    ...emptyCheckoutValues,
    fullName: user?.displayName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
  }))
  const [errors, setErrors] = useState<CheckoutErrors>({})
  const [couponInput, setCouponInput] = useState(
    () => window.localStorage.getItem('cemax:coupon') ?? '',
  )
  const [coupon, setCoupon] = useState<Coupon | null>(null)
  const [discount, setDiscount] = useState(0)
  const [checkingCoupon, setCheckingCoupon] = useState(false)
  const [placing, setPlacing] = useState(false)

  // Payment failures return here — surface the outcome.
  useEffect(() => {
    const payment = searchParams.get('payment')
    if (payment === 'failed') {
      notify({ message: 'Payment failed — your order is saved. Try again below.', tone: 'error' })
    } else if (payment === 'cancelled') {
      notify({ message: 'Payment cancelled — your order is saved and unpaid.', tone: 'warning' })
    }
  }, [searchParams, notify])

  // Prefill from the customer's default address (render-time adjust).
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null)
  const defaultAddress =
    user?.addresses?.find((entry) => entry.isDefault) ?? user?.addresses?.[0]
  if (user && defaultAddress && prefilledFor !== user.id) {
    setPrefilledFor(user.id)
    setValues((v) => ({
      ...v,
      fullName: v.fullName || defaultAddress.fullName,
      phone: v.phone || defaultAddress.phone,
      address: v.address || [defaultAddress.line1, defaultAddress.line2].filter(Boolean).join(', '),
      city: v.city || defaultAddress.city,
      state: v.state || defaultAddress.state,
      lga: v.lga || defaultAddress.lga || '',
    }))
  }

  const lgas = useMemo(() => NIGERIAN_LGAS[values.state] ?? [], [values.state])

  const set = (field: keyof CheckoutValues, value: string) => {
    setValues((v) => {
      const next = { ...v, [field]: value }
      if (field === 'state') next.lga = ''
      setErrors((e) => ({ ...e, [field]: validateField(field, next) }))
      return next
    })
  }

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase()
    if (!code) return
    setCheckingCoupon(true)
    const result = await couponsService.apply(code, subtotal)
    setCheckingCoupon(false)
    if (result.ok) {
      setCoupon(result.coupon)
      setDiscount(result.discount)
      window.localStorage.setItem('cemax:coupon', code)
      notify({ message: `${code} applied — you save ${formatNaira(result.discount)}.`, tone: 'success' })
    } else {
      setCoupon(null)
      setDiscount(0)
      notify({ message: result.reason, tone: 'error' })
    }
  }

  const settings = getSettings()
  const deliveryFee = deliveryFeeForMethod(
    subtotal - discount,
    values.deliveryMethod,
    values.state || undefined,
    settings,
  )
  const total = Math.max(0, subtotal - discount) + deliveryFee

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault()
    const errs = validateCheckout(values)
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      notify({ message: 'Please fix the highlighted fields.', tone: 'error' })
      return
    }
    setPlacing(true)
    try {
      const result = await ordersService.create({
        customer: {
          userId: user?.id,
          name: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        },
        shippingAddress:
          values.deliveryMethod === 'pickup'
            ? undefined
            : {
                fullName: values.fullName.trim(),
                phone: values.phone.trim(),
                line1: values.address.trim(),
                city: values.city.trim(),
                state: values.state,
                lga: values.lga || undefined,
              },
        lines: lines.map((line) => ({
          productId: line.product.id,
          variantKey: line.variant?.key,
          quantity: line.quantity,
        })),
        paymentMethod: values.paymentMethod,
        deliveryMethod: values.deliveryMethod,
        couponCode: coupon?.code,
        notes: values.instructions.trim() || undefined,
      })
      if (!result.ok) {
        notify({ message: result.reason, tone: 'error' })
        return
      }
      const order = result.order

      if (values.paymentMethod === 'pay-on-delivery') {
        clear()
        window.localStorage.removeItem('cemax:coupon')
        navigate(`/order-confirmation/${order.orderNumber}`)
        return
      }

      const provider = getPaymentProvider()
      const init = await provider.initializePayment({
        order,
        customer: { name: values.fullName.trim(), email: values.email.trim(), phone: values.phone.trim() },
        returnUrl: `${window.location.origin}/payment/callback`,
      })
      // Cart only clears after payment verifies — navigate to the gateway.
      window.location.assign(init.redirectUrl)
    } finally {
      setPlacing(false)
    }
  }

  if (!isReady) return <PageLoader label="Preparing checkout" />
  if (lines.length === 0) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={<ShoppingBag className="size-7" aria-hidden />}
          title="Nothing to check out"
          body="Add items to your cart first."
          action={
            <Link to="/shop" className="btn-primary mt-2 h-10 px-4 text-sm">
              Browse products
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-ink">Checkout</h1>
      <form onSubmit={placeOrder} className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Contact + delivery */}
          <section className="card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
              <MapPin className="size-5 text-brand" aria-hidden /> Contact &amp; delivery details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.fullName}>
                <input
                  className={cx('field', errors.fullName && 'field-invalid')}
                  value={values.fullName}
                  onChange={(event) => set('fullName', event.target.value)}
                  autoComplete="name"
                  placeholder="Adaeze Okafor"
                />
              </Field>
              <Field label="Phone number" error={errors.phone}>
                <input
                  className={cx('field', errors.phone && 'field-invalid')}
                  value={values.phone}
                  onChange={(event) => set('phone', event.target.value)}
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="0803 123 4567"
                />
              </Field>
              <Field label="Email address" error={errors.email}>
                <input
                  type="email"
                  className={cx('field', errors.email && 'field-invalid')}
                  value={values.email}
                  onChange={(event) => set('email', event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </Field>
            </div>

            {values.deliveryMethod !== 'pickup' && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Street address" error={errors.address}>
                    <input
                      className={cx('field', errors.address && 'field-invalid')}
                      value={values.address}
                      onChange={(event) => set('address', event.target.value)}
                      autoComplete="street-address"
                      placeholder="House number, street, area"
                    />
                  </Field>
                </div>
                <Field label="State" error={errors.state}>
                  <select
                    className={cx('field', errors.state && 'field-invalid')}
                    value={values.state}
                    onChange={(event) => set('state', event.target.value)}
                  >
                    <option value="">Select state</option>
                    {NIGERIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="LGA / City" error={errors.city ?? errors.lga}>
                  {lgas.length > 0 ? (
                    <select
                      className={cx('field', errors.lga && 'field-invalid')}
                      value={values.lga}
                      onChange={(event) => set('lga', event.target.value)}
                    >
                      <option value="">Select LGA</option>
                      {lgas.map((lga) => (
                        <option key={lga} value={lga}>
                          {lga}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={cx('field', errors.city && 'field-invalid')}
                      value={values.city}
                      onChange={(event) => set('city', event.target.value)}
                      placeholder="City or town"
                    />
                  )}
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Delivery instructions (optional)" error={errors.instructions}>
                    <textarea
                      className={cx('field min-h-20', errors.instructions && 'field-invalid')}
                      value={values.instructions}
                      onChange={(event) => set('instructions', event.target.value)}
                      placeholder="Landmark, gate code, preferred time…"
                    />
                  </Field>
                </div>
              </div>
            )}
          </section>

          {/* Delivery method */}
          <section className="card p-5">
            <h2 className="mb-4 text-base font-bold text-ink">Delivery method</h2>
            <div className="space-y-2" role="radiogroup" aria-label="Delivery method">
              {DELIVERY_METHODS.filter(
                (method) => method.id !== 'pickup' || settings.pickup.enabled,
              ).map((method) => {
                const fee = deliveryFeeForMethod(subtotal - discount, method.id, values.state || undefined, settings)
                return (
                  <label
                    key={method.id}
                    className={cx(
                      'flex cursor-pointer items-center gap-3 rounded-control border p-3.5 transition-colors',
                      values.deliveryMethod === method.id
                        ? 'border-brand bg-tint'
                        : 'border-line hover:border-ink/30',
                    )}
                  >
                    <input
                      type="radio"
                      name="delivery-method"
                      className="checkbox"
                      checked={values.deliveryMethod === method.id}
                      onChange={() => set('deliveryMethod', method.id)}
                    />
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-ink">{method.label}</span>
                      <span className="text-xs text-muted">
                        {method.estimate}
                        {method.note ? ` — ${method.note}` : ''}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-ink">
                      {fee === 0 ? 'Free' : formatNaira(fee)}
                    </span>
                  </label>
                )
              })}
            </div>
          </section>

          {/* Payment method */}
          <section className="card p-5">
            <h2 className="mb-4 text-base font-bold text-ink">Payment method</h2>
            <div className="space-y-2" role="radiogroup" aria-label="Payment method">
              <label
                className={cx(
                  'flex cursor-pointer items-center gap-3 rounded-control border p-3.5',
                  values.paymentMethod === 'bachs' ? 'border-brand bg-tint' : 'border-line hover:border-ink/30',
                )}
              >
                <input
                  type="radio"
                  name="payment-method"
                  className="checkbox"
                  checked={values.paymentMethod === 'bachs'}
                  onChange={() => set('paymentMethod', 'bachs')}
                />
                <CreditCard className="size-5 text-brand" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-ink">Pay online — bachs.io</span>
                  <span className="text-xs text-muted">Card, bank transfer &amp; USSD — secured by bachs.io</span>
                </span>
              </label>
              <label
                className={cx(
                  'flex cursor-pointer items-center gap-3 rounded-control border p-3.5',
                  values.paymentMethod === 'pay-on-delivery'
                    ? 'border-brand bg-tint'
                    : 'border-line hover:border-ink/30',
                )}
              >
                <input
                  type="radio"
                  name="payment-method"
                  className="checkbox"
                  checked={values.paymentMethod === 'pay-on-delivery'}
                  onChange={() => set('paymentMethod', 'pay-on-delivery')}
                />
                <HandCoins className="size-5 text-brand" aria-hidden />
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-ink">Pay on delivery / pickup</span>
                  <span className="text-xs text-muted">Pay cash or transfer when your order arrives</span>
                </span>
              </label>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="card h-fit p-5 lg:sticky lg:top-40">
          <h2 className="text-base font-bold text-ink">Order summary</h2>
          <ul className="mt-3 max-h-56 space-y-3 overflow-y-auto">
            {lines.map((line) => (
              <li key={`${line.product.id}|${line.variant?.key ?? ''}`} className="flex items-center gap-3">
                <img
                  src={line.product.images[0]}
                  alt=""
                  className="size-12 rounded-md border border-line bg-canvas object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-sm font-medium">{line.product.name}</span>
                  <span className="text-xs text-muted">
                    {line.variant?.label ? `${line.variant.label} · ` : ''}×{line.quantity}
                  </span>
                </span>
                <span className="text-sm font-semibold">{formatNaira(line.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex gap-2 border-t border-line pt-3">
            <input
              value={couponInput}
              onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
              placeholder="Promo code"
              aria-label="Promo code"
              className="field h-10"
            />
            <button
              type="button"
              onClick={applyCoupon}
              disabled={checkingCoupon || !couponInput.trim()}
              className="btn-outline h-10 px-4 text-sm"
            >
              {checkingCoupon ? '…' : 'Apply'}
            </button>
          </div>
          {coupon && (
            <p className="mt-2 flex items-center justify-between text-xs text-success">
              {coupon.code} applied
              <button
                type="button"
                className="font-medium text-error hover:underline"
                onClick={() => {
                  setCoupon(null)
                  setDiscount(0)
                  window.localStorage.removeItem('cemax:coupon')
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
              <dt className="text-muted">Delivery</dt>
              <dd className="font-semibold">{deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-2.5 text-base font-extrabold">
              <dt>Total</dt>
              <dd>{formatNaira(total)}</dd>
            </div>
          </dl>

          <button type="submit" className="btn-primary mt-4 w-full" disabled={placing}>
            {placing ? (
              <>
                <Spinner /> Placing order…
              </>
            ) : values.paymentMethod === 'bachs' ? (
              <>
                <Lock className="size-4" aria-hidden /> Pay {formatNaira(total)} securely
              </>
            ) : (
              'Place order — pay on delivery'
            )}
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            Your order is only confirmed once payment completes.
          </p>
        </aside>
      </form>
    </div>
  )
}
