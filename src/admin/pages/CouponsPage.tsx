import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminField, AdminTable, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { cx, formatDate, formatNaira } from '@/lib/format'
import type { CouponDiscountType } from '@/lib/constants'
import { couponsService } from '@/services/coupons.service'
import { onDbChange } from '@/services/db'
import type { Coupon } from '@/types'

interface Draft {
  id?: string
  code: string
  description: string
  discountType: CouponDiscountType
  discountValue: string
  minimumPurchase: string
  maximumDiscount: string
  usageLimit: string
  endDate: string
  active: boolean
}

const toDraft = (coupon: Coupon): Draft => ({
  id: coupon.id,
  code: coupon.code,
  description: coupon.description ?? '',
  discountType: coupon.discountType,
  discountValue: String(coupon.discountValue),
  minimumPurchase: coupon.minimumPurchase ? String(coupon.minimumPurchase) : '',
  maximumDiscount: coupon.maximumDiscount ? String(coupon.maximumDiscount) : '',
  usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : '',
  endDate: coupon.endDate?.slice(0, 10) ?? '',
  active: coupon.active !== false,
})

const blankDraft: Draft = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '10',
  minimumPurchase: '',
  maximumDiscount: '',
  usageLimit: '',
  endDate: '',
  active: true,
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[] | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const notify = useToast()

  useEffect(() => {
    const load = () => couponsService.list().then(setCoupons)
    load()
    return onDbChange(load)
  }, [])

  if (coupons === null) return <PageLoader label="Loading coupons" />

  const save = async () => {
    if (!editing) return
    const value = Number(editing.discountValue)
    if (!editing.code.trim()) {
      notify({ message: 'Code is required.', tone: 'error' })
      return
    }
    if (!Number.isFinite(value) || value <= 0) {
      notify({ message: 'Enter a valid discount value.', tone: 'error' })
      return
    }
    const patch: Omit<Coupon, 'id' | 'code'> & { code: string } = {
      code: editing.code,
      description: editing.description.trim() || undefined,
      discountType: editing.discountType,
      discountValue: value,
      minimumPurchase: editing.minimumPurchase ? Number(editing.minimumPurchase) : undefined,
      maximumDiscount: editing.maximumDiscount ? Number(editing.maximumDiscount) : undefined,
      usageLimit: editing.usageLimit ? Number(editing.usageLimit) : undefined,
      endDate: editing.endDate ? new Date(editing.endDate).toISOString() : undefined,
      active: editing.active,
    }
    if (editing.id) await couponsService.update(editing.id, patch)
    else {
      if (coupons.some((c) => c.code === editing.code.trim().toUpperCase())) {
        notify({ message: 'That code already exists.', tone: 'error' })
        return
      }
      await couponsService.create(patch)
    }
    setEditing(null)
    notify({ message: 'Coupon saved.', tone: 'success' })
  }

  const exhausted = (coupon: Coupon) =>
    coupon.usageLimit !== undefined && (coupon.usedCount ?? 0) >= coupon.usageLimit

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Coupons</h1>
          <p className="text-sm text-muted">{coupons.length} promo codes</p>
        </div>
        <button type="button" className="btn-primary h-10 px-4 text-sm" onClick={() => setEditing({ ...blankDraft })}>
          <Plus className="size-4" aria-hidden /> New coupon
        </button>
      </div>

      <AdminTable head={['Code', 'Discount', 'Min spend', 'Usage', 'Valid until', 'Active', '']}>
        {coupons.map((coupon) => (
          <tr key={coupon.id}>
            <td className="px-4 py-3">
              <p className="font-mono font-bold">{coupon.code}</p>
              <p className="max-w-56 truncate text-xs text-muted">{coupon.description}</p>
            </td>
            <td className="px-4 py-3 font-semibold">
              {coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : formatNaira(coupon.discountValue)}
              {coupon.maximumDiscount ? <span className="block text-[10px] font-normal text-muted">max {formatNaira(coupon.maximumDiscount)}</span> : null}
            </td>
            <td className="px-4 py-3">{coupon.minimumPurchase ? formatNaira(coupon.minimumPurchase) : '—'}</td>
            <td className="px-4 py-3">
              {coupon.usedCount ?? 0}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
              {exhausted(coupon) && <span className="ml-1 text-[10px] font-bold text-error">EXHAUSTED</span>}
            </td>
            <td className="px-4 py-3 text-muted">{coupon.endDate ? formatDate(coupon.endDate) : 'No expiry'}</td>
            <td className="px-4 py-3">
              <Toggle
                checked={coupon.active !== false}
                label={`Toggle ${coupon.code}`}
                onChange={(next) => couponsService.update(coupon.id, { active: next })}
              />
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-1">
                <button type="button" aria-label={`Edit ${coupon.code}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink" onClick={() => setEditing(toDraft(coupon))}>
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${coupon.code}`}
                  className="grid size-8 place-items-center rounded-md text-muted hover:bg-error/5 hover:text-error"
                  onClick={async () => {
                    await couponsService.remove(coupon.id)
                    notify({ message: 'Coupon deleted.', tone: 'info' })
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit coupon' : 'New coupon'}>
        {editing && (
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <AdminField label="Code" hint="Stored uppercase; customers enter this at cart/checkout.">
              <input className="field font-mono uppercase" required value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })} />
            </AdminField>
            <AdminField label="Type">
              <select className="field" value={editing.discountType} onChange={(e) => setEditing({ ...editing, discountType: e.target.value as CouponDiscountType })}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed amount (₦)</option>
              </select>
            </AdminField>
            <AdminField label={editing.discountType === 'percentage' ? 'Percent off' : 'Amount off (₦)'}>
              <input type="number" min="0" className="field" required value={editing.discountValue} onChange={(e) => setEditing({ ...editing, discountValue: e.target.value })} />
            </AdminField>
            <AdminField label="Max discount (₦, optional)" hint="Caps percentage discounts.">
              <input type="number" min="0" className="field" value={editing.maximumDiscount} onChange={(e) => setEditing({ ...editing, maximumDiscount: e.target.value })} />
            </AdminField>
            <AdminField label="Min spend (₦, optional)">
              <input type="number" min="0" className="field" value={editing.minimumPurchase} onChange={(e) => setEditing({ ...editing, minimumPurchase: e.target.value })} />
            </AdminField>
            <AdminField label="Usage limit (optional)">
              <input type="number" min="0" className="field" value={editing.usageLimit} onChange={(e) => setEditing({ ...editing, usageLimit: e.target.value })} />
            </AdminField>
            <AdminField label="Expires on (optional)">
              <input type="date" className="field" value={editing.endDate} onChange={(e) => setEditing({ ...editing, endDate: e.target.value })} />
            </AdminField>
            <AdminField label="Description" className="sm:col-span-2">
              <input className="field" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="e.g. End-of-month sale" />
            </AdminField>
            <label className={cx('flex items-center gap-2 text-sm sm:col-span-2')}>
              <input type="checkbox" className="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              Active (customers can apply it)
            </label>
            <button type="submit" className="btn-primary sm:col-span-2">Save coupon</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
