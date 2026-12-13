import { useEffect, useMemo, useState } from 'react'
import { AdminTable } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/States'
import { OrderStatusChip } from '@/pages/AccountPage'
import { useToast } from '@/context/toast-context'
import { cx, formatDateTime, formatNaira } from '@/lib/format'
import { ORDER_STATUS, STAFF_ORDER_TRANSITIONS, type OrderStatus } from '@/lib/constants'
import { ordersService } from '@/services/orders.service'
import { onDbChange } from '@/services/db'
import type { Order } from '@/types'

const TABS: Array<{ id: 'all' | OrderStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'paid', label: 'Paid' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'refunded', label: 'Refunded' },
]

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [tab, setTab] = useState<'all' | OrderStatus>('all')
  const [selected, setSelected] = useState<Order | null>(null)
  const [note, setNote] = useState('')
  const notify = useToast()

  useEffect(() => {
    const load = () => ordersService.list().then(setOrders)
    load()
    return onDbChange(load)
  }, [])

  // Modal shows the freshest copy of the selected order after db changes.
  const displayed = selected
    ? (orders ?? []).find((order) => order.id === selected.id) ?? selected
    : null

  const visible = useMemo(
    () =>
      (orders ?? [])
        .filter((order) => tab === 'all' || order.orderStatus === tab)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [orders, tab],
  )

  const changeStatus = async (order: Order, next: OrderStatus) => {
    const result = await ordersService.updateStatus(order.id, next)
    if (result.ok) notify({ message: `${order.orderNumber} → ${next}`, tone: 'success' })
    else notify({ message: result.reason ?? 'Could not update order.', tone: 'error' })
  }

  if (orders === null) return <PageLoader label="Loading orders" />

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-ink">Orders</h1>
        <p className="text-sm text-muted">{orders.length} orders</p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto">
        {TABS.map((t) => {
          const count =
            t.id === 'all' ? orders.length : orders.filter((o) => o.orderStatus === t.id).length
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cx(
                'whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold',
                tab === t.id ? 'bg-ink text-white' : 'border border-line bg-white text-muted hover:text-ink',
              )}
            >
              {t.label} ({count})
            </button>
          )
        })}
      </div>

      <AdminTable head={['Order', 'Customer', 'Items', 'Total', 'Payment', 'Status']}>
        {visible.map((order) => (
          <tr
            key={order.id}
            className="cursor-pointer hover:bg-canvas/60"
            onClick={() => {
              setSelected(order)
              setNote(order.notes ?? '')
            }}
          >
            <td className="px-4 py-3">
              <p className="font-semibold text-brand">{order.orderNumber}</p>
              <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
            </td>
            <td className="px-4 py-3">
              <p className="font-medium">{order.customer.name}</p>
              <p className="text-xs text-muted">{order.customer.phone}</p>
            </td>
            <td className="px-4 py-3">{order.items.reduce((s, i) => s + i.quantity, 0)}</td>
            <td className="px-4 py-3 font-semibold">{formatNaira(order.total)}</td>
            <td className="px-4 py-3">
              <span className={cx('chip capitalize', order.paymentStatus === 'paid' ? 'bg-success/10 text-success' : order.paymentStatus === 'failed' ? 'bg-error/10 text-error' : 'bg-[#b07600]/10 text-[#b07600]')}>
                {order.paymentStatus}
              </span>
            </td>
            <td className="px-4 py-3"><OrderStatusChip status={order.orderStatus} /></td>
          </tr>
        ))}
      </AdminTable>

      {/* Detail modal */}
      <Modal open={displayed !== null} onClose={() => setSelected(null)} title={displayed ? `Order ${displayed.orderNumber}` : ''} wide>
        {displayed && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Items</h3>
              <ul className="space-y-2">
                {displayed.items.map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    {item.image && <img src={item.image} alt="" className="size-10 rounded-md border border-line bg-canvas object-cover" />}
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium">{item.name}</span>
                      <span className="text-xs text-muted">{item.variantLabel ? `${item.variantLabel} · ` : ''}×{item.quantity}</span>
                    </span>
                    <span className="text-sm font-semibold">{formatNaira(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatNaira(displayed.subtotal)}</dd></div>
                {displayed.discount > 0 && <div className="flex justify-between text-success"><dt>Discount ({displayed.couponCode})</dt><dd>-{formatNaira(displayed.discount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{formatNaira(displayed.deliveryFee)}</dd></div>
                <div className="flex justify-between font-extrabold"><dt>Total</dt><dd>{formatNaira(displayed.total)}</dd></div>
              </dl>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Customer</h3>
              <p className="text-sm">{displayed.customer.name}</p>
              <p className="text-sm text-muted">{displayed.customer.email}</p>
              <p className="text-sm text-muted">{displayed.customer.phone}</p>
              {displayed.shippingAddress && (
                <p className="mt-2 text-sm text-muted">
                  {displayed.shippingAddress.line1}
                  {displayed.shippingAddress.lga ? `, ${displayed.shippingAddress.lga}` : ''},{' '}
                  {displayed.shippingAddress.city}, {displayed.shippingAddress.state}
                </p>
              )}
              <p className="mt-2 text-sm capitalize text-muted">
                {displayed.deliveryMethod} delivery · {displayed.paymentMethod === 'bachs' ? 'Online (bachs.io)' : 'Pay on delivery'} · {displayed.paymentStatus}
              </p>
              {displayed.paymentReference && <p className="break-all text-xs text-muted">{displayed.paymentReference}</p>}

              <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted">Update status</h3>
              <div className="flex flex-wrap gap-1.5">
                {ORDER_STATUS.map((status) => {
                  const allowed = (STAFF_ORDER_TRANSITIONS[displayed.orderStatus] ?? []).includes(status)
                  const current = displayed.orderStatus === status
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={!allowed || current}
                      onClick={() => changeStatus(displayed, status)}
                      className={cx(
                        'chip capitalize',
                        current
                          ? 'bg-ink text-white'
                          : allowed
                            ? 'border border-line bg-white text-ink hover:border-ink/40'
                            : 'cursor-not-allowed bg-canvas text-muted/50',
                      )}
                    >
                      {status}
                    </button>
                  )
                })}
              </div>
              {displayed.paymentMethod === 'pay-on-delivery' && displayed.paymentStatus !== 'paid' && (
                <button
                  type="button"
                  className="btn-outline mt-3 h-9 px-3 text-xs"
                  onClick={async () => {
                    await ordersService.markPaid(displayed.id)
                    notify({ message: 'Marked as paid.', tone: 'success' })
                  }}
                >
                  Mark as paid (cash collected)
                </button>
              )}

              <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted">Internal note</h3>
              <textarea
                className="field min-h-16 text-sm"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Notes for staff…"
              />
              <button
                type="button"
                className="btn-outline mt-2 h-9 px-3 text-xs"
                onClick={async () => {
                  await ordersService.updateNote(displayed.id, note)
                  notify({ message: 'Note saved.', tone: 'success' })
                }}
              >
                Save note
              </button>
            </div>

            {(displayed.timeline ?? []).length > 0 && (
              <div className="sm:col-span-2">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Timeline</h3>
                <ol className="space-y-2">
                  {[...displayed.timeline!].reverse().map((entry, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs">
                      <span className={cx('mt-0.5 size-2 rounded-full', i === 0 ? 'bg-brand' : 'bg-line')} />
                      <span>
                        <span className="font-semibold">{entry.label}</span>
                        <span className="ml-2 text-muted">{formatDateTime(entry.at)}</span>
                        {entry.description && <span className="block text-muted">{entry.description}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
