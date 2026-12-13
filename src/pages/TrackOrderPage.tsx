import { PackageSearch } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, Spinner } from '@/components/ui/States'
import { OrderStatusChip } from '@/pages/AccountPage'
import { usePageMeta } from '@/hooks/usePageMeta'
import { formatDateTime, formatNaira } from '@/lib/format'
import { ordersService } from '@/services/orders.service'
import type { Order } from '@/types'

/** Public order tracking — enter order number + email. */
export default function TrackOrderPage() {
  usePageMeta('Track your order')
  const [orderNumber, setOrderNumber] = useState('')
  const [email, setEmail] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)

  const search = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    setOrder(null)
    setSearching(true)
    const found = await ordersService.getByOrderNumber(orderNumber.trim().toUpperCase())
    setSearching(false)
    if (!found) {
      setError('No order found with that reference. Check your confirmation email.')
      return
    }
    if (found.customer.email.toLowerCase() !== email.trim().toLowerCase()) {
      setError('That email doesn\'t match this order.')
      return
    }
    setOrder(found)
  }

  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="text-2xl font-extrabold text-ink">Track your order</h1>
      <p className="mt-1 text-sm text-muted">
        Enter the order number from your confirmation email (e.g. CEX-261213-K7QX9).
      </p>

      <form onSubmit={search} className="card mt-6 grid gap-3 p-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Order number</span>
          <input
            className="field"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="CEX-…"
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email used at checkout</span>
          <input
            type="email"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>
        {error && <p className="text-sm text-error sm:col-span-2" role="alert">{error}</p>}
        <button type="submit" className="btn-primary sm:col-span-2" disabled={searching}>
          {searching ? <Spinner /> : 'Track order'}
        </button>
      </form>

      {order && (
        <div className="card mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-ink">{order.orderNumber}</p>
              <p className="text-xs text-muted">Placed {formatDateTime(order.createdAt)}</p>
            </div>
            <OrderStatusChip status={order.orderStatus} />
          </div>
          <ol className="mt-4 space-y-3">
            {[...(order.timeline ?? [])].reverse().map((entry, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className={`mt-1 size-2.5 shrink-0 rounded-full ${i === 0 ? 'bg-brand' : 'bg-line'}`} />
                <div>
                  <p className="text-sm font-semibold text-ink">{entry.label}</p>
                  <p className="text-xs text-muted">{formatDateTime(entry.at)}</p>
                  {entry.description && <p className="text-xs text-muted">{entry.description}</p>}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-4 border-t border-line pt-3 text-sm">
            <p className="text-muted">
              {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Total{' '}
              <strong className="text-ink">{formatNaira(order.total)}</strong>
              {order.trackingNumber ? ` · Tracking ${order.trackingNumber}` : ''}
            </p>
          </div>
        </div>
      )}

      {!order && !error && (
        <div className="mt-8">
          <EmptyState
            icon={<PackageSearch className="size-7" aria-hidden />}
            title="Waiting for your order number"
            body="Tip: signed-in customers can see all their orders under Account → My orders."
          />
        </div>
      )}
    </div>
  )
}
