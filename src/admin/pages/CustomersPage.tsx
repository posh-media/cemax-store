import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AdminTable, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, PageLoader } from '@/components/ui/States'
import { OrderStatusChip } from '@/pages/AccountPage'
import { cx, formatDate, formatNaira } from '@/lib/format'
import { ordersService } from '@/services/orders.service'
import { usersService } from '@/services/users.service'
import { onDbChange } from '@/services/db'
import type { Order, PublicUser } from '@/types'

export default function AdminCustomersPage() {
  const [users, setUsers] = useState<PublicUser[] | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<PublicUser | null>(null)

  useEffect(() => {
    const load = () => {
      usersService.list().then(setUsers)
      ordersService.list().then(setOrders)
    }
    load()
    return onDbChange(load)
  }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (users ?? []).filter(
      (user) =>
        user.role === 'customer' &&
        (!q ||
          user.displayName.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          (user.phone ?? '').includes(q)),
    )
  }, [users, search])

  const displayed = selected
    ? (users ?? []).find((user) => user.id === selected.id) ?? selected
    : null

  if (users === null) return <PageLoader label="Loading customers" />

  const statsFor = (email: string) => {
    const mine = orders.filter((order) => order.customer.email === email)
    return {
      count: mine.length,
      spend: mine.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0),
    }
  }

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-ink">Customers</h1>
        <p className="text-sm text-muted">{visible.length} registered customers</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          className="field h-10 w-full max-w-80 pl-9"
          placeholder="Search name, email or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search customers"
        />
      </div>

      <AdminTable
        head={['Customer', 'Contact', 'Joined', 'Orders', 'Spend', 'Active']}
        empty={visible.length === 0 ? <EmptyState title="No customers found" body="Try a different search." /> : undefined}
      >
        {visible.map((user) => {
          const stats = statsFor(user.email)
          return (
            <tr key={user.id} className="cursor-pointer hover:bg-canvas/60" onClick={() => setSelected(user)}>
              <td className="px-4 py-3">
                <p className="font-semibold">{user.displayName}</p>
                <p className="text-xs text-muted">{user.id}</p>
              </td>
              <td className="px-4 py-3">
                <p>{user.email}</p>
                <p className="text-xs text-muted">{user.phone ?? '—'}</p>
              </td>
              <td className="px-4 py-3 text-muted">{formatDate(user.createdAt)}</td>
              <td className="px-4 py-3">{stats.count}</td>
              <td className="px-4 py-3 font-semibold">{formatNaira(stats.spend)}</td>
              <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                <Toggle
                  checked={user.status !== 'suspended'}
                  label={`Toggle ${user.displayName}`}
                  onChange={(next) => usersService.setStatus(user.id, next ? 'active' : 'suspended')}
                />
              </td>
            </tr>
          )
        })}
      </AdminTable>

      <Modal open={displayed !== null} onClose={() => setSelected(null)} title={displayed?.displayName ?? ''} wide>
        {displayed && (
          <div>
            <div className={cx('mb-4 flex flex-wrap gap-4 text-sm')}>
              <span>{displayed.email}</span>
              <span className="text-muted">{displayed.phone ?? 'No phone'}</span>
              <span className={cx('chip', displayed.status === 'suspended' ? 'bg-error/10 text-error' : 'bg-success/10 text-success')}>
                {displayed.status ?? 'active'}
              </span>
            </div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Saved addresses</h3>
            {(displayed.addresses ?? []).length === 0 && <p className="mb-4 text-sm text-muted">None saved.</p>}
            <ul className="mb-4 space-y-2">
              {(displayed.addresses ?? []).map((address) => (
                <li key={address.id} className="rounded-control border border-line p-3 text-sm">
                  <p className="font-medium">{address.label ?? 'Address'}</p>
                  <p className="text-muted">
                    {address.line1}, {address.city}, {address.state}
                  </p>
                </li>
              ))}
            </ul>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Orders</h3>
            <ul className="space-y-2">
              {orders
                .filter((order) => order.customer.email === displayed.email)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-3 rounded-control border border-line p-3 text-sm">
                    <div>
                      <p className="font-semibold">{order.orderNumber}</p>
                      <p className="text-xs text-muted">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatNaira(order.total)}</span>
                      <OrderStatusChip status={order.orderStatus} />
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  )
}
