import { CheckCircle2, Clock, Package, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageLoader } from '@/components/ui/States'
import { usePageMeta } from '@/hooks/usePageMeta'
import { formatDateTime, formatNaira } from '@/lib/format'
import { ordersService } from '@/services/orders.service'
import type { Order } from '@/types'

export default function OrderConfirmationPage() {
  usePageMeta('Order confirmed')
  const { reference } = useParams()
  const [order, setOrder] = useState<Order | null | undefined>(undefined)

  useEffect(() => {
    if (!reference) return
    ordersService.getByOrderNumber(reference).then(setOrder)
  }, [reference])

  if (order === undefined) return <PageLoader label="Loading order" />
  if (order === null) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Order not found</h1>
        <p className="mt-2 text-sm text-muted">Check the reference or contact support.</p>
        <Link to="/shop" className="btn-primary mt-5 inline-flex h-10 px-4 text-sm">
          Continue shopping
        </Link>
      </div>
    )
  }

  const paid = order.paymentStatus === 'paid'
  const pod = order.paymentMethod === 'pay-on-delivery'

  return (
    <div className="container-page max-w-3xl py-10">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-success/10">
          {paid || pod ? (
            <CheckCircle2 className="size-9 text-success" aria-hidden />
          ) : (
            <Clock className="size-9 text-[#b07600]" aria-hidden />
          )}
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-ink sm:text-3xl">
          {paid
            ? 'Payment successful — order confirmed!'
            : pod
              ? 'Order placed — pay on delivery'
              : 'Order received'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Order <strong className="text-ink">{order.orderNumber}</strong> · placed{' '}
          {formatDateTime(order.createdAt)}
        </p>
        <p className="mt-1 text-sm text-muted">
          A confirmation has been sent to {order.customer.email}
        </p>
      </div>

      <div className="card mt-8 p-5">
        <h2 className="text-base font-bold text-ink">Order details</h2>
        <ul className="mt-3 divide-y divide-line">
          {order.items.map((item, i) => (
            <li key={i} className="flex items-center gap-3 py-3">
              {item.image && (
                <img src={item.image} alt="" className="size-12 rounded-md border border-line bg-canvas object-cover" />
              )}
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">{item.name}</span>
                <span className="text-xs text-muted">
                  {item.variantLabel ? `${item.variantLabel} · ` : ''}Qty {item.quantity}
                </span>
              </span>
              <span className="text-sm font-semibold">{formatNaira(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatNaira(order.subtotal)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-success">
              <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
              <dd>-{formatNaira(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryFee === 0 ? 'Free' : formatNaira(order.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-extrabold">
            <dt>Total</dt><dd>{formatNaira(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Package className="size-4 text-brand" aria-hidden /> Delivery
          </h3>
          <p className="mt-2 text-sm capitalize text-muted">{order.deliveryMethod} delivery — {order.deliveryEstimate}</p>
          {order.shippingAddress ? (
            <p className="mt-1 text-sm text-muted">
              {order.shippingAddress.fullName}
              <br />
              {order.shippingAddress.line1}
              {order.shippingAddress.lga ? `, ${order.shippingAddress.lga}` : ''}
              <br />
              {order.shippingAddress.city}, {order.shippingAddress.state}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted">Store pickup — bring your order number.</p>
          )}
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-bold text-ink">Payment</h3>
          <p className="mt-2 text-sm text-muted">
            {order.paymentMethod === 'bachs' ? 'Paid online via bachs.io' : 'Pay on delivery'}
          </p>
          {order.paymentReference && (
            <p className="mt-1 break-all text-xs text-muted">Ref: {order.paymentReference}</p>
          )}
          <p className="mt-1 text-sm">
            <span className={`chip ${paid ? 'bg-success/10 text-success' : 'bg-[#b07600]/10 text-[#b07600]'}`}>
              {order.paymentStatus}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/track-order" className="btn-outline h-10 px-4 text-sm">Track this order</Link>
        <button type="button" className="btn-outline h-10 px-4 text-sm" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> Print receipt
        </button>
        <Link to="/shop" className="btn-primary h-10 px-4 text-sm">Continue shopping</Link>
      </div>
    </div>
  )
}
