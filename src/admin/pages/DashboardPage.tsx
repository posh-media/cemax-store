import { ClipboardList, Package, TriangleAlert, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminTable, Stat } from '@/admin/admin-ui'
import { PageLoader } from '@/components/ui/States'
import { OrderStatusChip } from '@/pages/AccountPage'
import { formatNaira, formatDateTime, cx } from '@/lib/format'
import { LOW_STOCK_THRESHOLD } from '@/lib/constants'
import { ordersService } from '@/services/orders.service'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Order, Product } from '@/types'

function lastNDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (n - 1 - i))
    return d.toISOString().slice(0, 10)
  })
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [products, setProducts] = useState<Product[] | null>(null)

  useEffect(() => {
    const load = () => {
      ordersService.list().then(setOrders)
      productsService.listAll().then(setProducts)
    }
    load()
    return onDbChange(load)
  }, [])

  if (orders === null || products === null) return <PageLoader label="Loading dashboard" />

  const revenueOrders = orders.filter((order) => order.paymentStatus === 'paid')
  const revenue = revenueOrders.reduce((sum, order) => sum + order.total, 0)
  const pending = orders.filter((order) => ['pending', 'paid', 'processing'].includes(order.orderStatus)).length
  const lowStock = products.filter((product) => product.stock <= LOW_STOCK_THRESHOLD)

  // Revenue by day for the last 14 days
  const days = lastNDays(14)
  const byDay = days.map((day) => ({
    day,
    total: revenueOrders
      .filter((order) => (order.paidAt ?? order.createdAt).startsWith(day))
      .reduce((sum, order) => sum + order.total, 0),
  }))
  const maxDay = Math.max(1, ...byDay.map((d) => d.total))

  // Top products by units sold (paid orders)
  const sold = new Map<string, { name: string; units: number; revenue: number }>()
  for (const order of revenueOrders) {
    for (const item of order.items) {
      const entry = sold.get(item.productId) ?? { name: item.name, units: 0, revenue: 0 }
      entry.units += item.quantity
      entry.revenue += item.lineTotal
      sold.set(item.productId, entry)
    }
  }
  const top = [...sold.entries()].sort((a, b) => b[1].units - a[1].units).slice(0, 5)
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-ink">Dashboard</h1>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Revenue (paid)" value={formatNaira(revenue)} icon={<Wallet className="size-5" aria-hidden />} hint={`${revenueOrders.length} paid orders`} />
        <Stat label="Orders" value={orders.length} icon={<ClipboardList className="size-5" aria-hidden />} hint={`${pending} need attention`} />
        <Stat label="Products" value={products.length} icon={<Package className="size-5" aria-hidden />} hint={`${products.filter((p) => p.status === 'published').length} live`} />
        <Stat label="Low stock" value={lowStock.length} icon={<TriangleAlert className="size-5" aria-hidden />} hint="≤ 5 units left" />
      </div>

      {/* Revenue chart */}
      <section className="card p-5">
        <h2 className="mb-4 text-base font-bold text-ink">Revenue — last 14 days</h2>
        <div className="flex h-40 items-end gap-1.5" role="img" aria-label="Revenue bar chart">
          {byDay.map(({ day, total }) => (
            <div key={day} className="group flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-semibold text-muted opacity-0 transition-opacity group-hover:opacity-100">
                {total > 0 ? formatNaira(total) : ''}
              </span>
              <div
                className={cx('w-full rounded-t', total > 0 ? 'bg-brand' : 'bg-line/60')}
                style={{ height: `${Math.max(4, (total / maxDay) * 100)}%` }}
                title={`${day}: ${formatNaira(total)}`}
              />
              <span className="text-[9px] text-muted">{day.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recent orders */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand hover:underline">View all</Link>
          </div>
          <AdminTable head={['Order', 'Customer', 'Total', 'Status']}>
            {recent.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3">
                  <Link to="/admin/orders" className="font-semibold text-brand hover:underline">{order.orderNumber}</Link>
                  <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                </td>
                <td className="px-4 py-3">{order.customer.name}</td>
                <td className="px-4 py-3 font-semibold">{formatNaira(order.total)}</td>
                <td className="px-4 py-3"><OrderStatusChip status={order.orderStatus} /></td>
              </tr>
            ))}
          </AdminTable>
        </section>

        <div className="space-y-6">
          {/* Low stock */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <TriangleAlert className="size-4 text-[#b07600]" aria-hidden /> Low stock alerts
              </h2>
              <Link to="/admin/products" className="text-sm font-semibold text-brand hover:underline">Manage</Link>
            </div>
            <div className="card divide-y divide-line">
              {lowStock.length === 0 && <p className="p-4 text-sm text-muted">All products are well stocked.</p>}
              {lowStock.slice(0, 5).map((product) => (
                <div key={product.id} className="flex items-center gap-3 p-3.5">
                  <img src={product.images[0]} alt="" className="size-10 rounded-md border border-line bg-canvas object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className={cx('text-xs font-semibold', product.stock === 0 ? 'text-error' : 'text-[#b07600]')}>
                      {product.stock === 0 ? 'Out of stock' : `${product.stock} left`}
                    </p>
                  </div>
                  <Link to={`/admin/products?edit=${product.id}`} className="text-xs font-semibold text-brand hover:underline">Restock</Link>
                </div>
              ))}
            </div>
          </section>

          {/* Top products */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Top products by units sold</h2>
            <div className="card divide-y divide-line">
              {top.length === 0 && <p className="p-4 text-sm text-muted">No sales yet.</p>}
              {top.map(([id, entry]) => (
                <div key={id} className="flex items-center justify-between gap-3 p-3.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">{entry.name}</span>
                  <span className="shrink-0 text-muted">{entry.units} sold · {formatNaira(entry.revenue)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
