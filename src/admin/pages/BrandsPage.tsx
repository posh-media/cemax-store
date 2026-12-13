import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminField, AdminTable, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { catalogService } from '@/services/catalog.service'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Brand } from '@/types'

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<Brand[] | null>(null)
  const [editing, setEditing] = useState<Partial<Brand> | null>(null)
  const [productBrands, setProductBrands] = useState<Set<string>>(new Set())
  const notify = useToast()

  useEffect(() => {
    const load = () => {
      catalogService.brands.listAll().then(setBrands)
      productsService.listAll().then((products) =>
        setProductBrands(new Set(products.map((p) => p.brandId).filter(Boolean) as string[])),
      )
    }
    load()
    return onDbChange(load)
  }, [])

  if (brands === null) return <PageLoader label="Loading brands" />

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Brands</h1>
          <p className="text-sm text-muted">{brands.length} brands</p>
        </div>
        <button type="button" className="btn-primary h-10 px-4 text-sm" onClick={() => setEditing({ name: '', active: true, priority: 99 })}>
          <Plus className="size-4" aria-hidden /> New brand
        </button>
      </div>

      <AdminTable head={['Name', 'Slug', 'Order', 'Active', '']}>
        {brands.map((brand) => (
          <tr key={brand.id}>
            <td className="px-4 py-3 font-semibold">{brand.name}</td>
            <td className="px-4 py-3 text-muted">{brand.slug}</td>
            <td className="px-4 py-3">{brand.priority ?? '—'}</td>
            <td className="px-4 py-3">
              <Toggle
                checked={brand.active !== false}
                label={`Toggle ${brand.name}`}
                onChange={(next) => catalogService.brands.update(brand.id, { active: next })}
              />
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-1">
                <button type="button" aria-label={`Edit ${brand.name}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink" onClick={() => setEditing({ ...brand })}>
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${brand.name}`}
                  className="grid size-8 place-items-center rounded-md text-muted hover:bg-error/5 hover:text-error"
                  onClick={async () => {
                    if (productBrands.has(brand.id)) {
                      notify({ message: 'Products still use this brand — reassign them first.', tone: 'warning' })
                      return
                    }
                    await catalogService.brands.remove(brand.id)
                    notify({ message: 'Brand deleted.', tone: 'info' })
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit brand' : 'New brand'}>
        {editing && (
          <form
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault()
              if (editing.id) await catalogService.brands.update(editing.id, editing)
              else
                await catalogService.brands.create({
                  name: editing.name!.trim(),
                  priority: editing.priority,
                  active: editing.active,
                })
              setEditing(null)
              notify({ message: 'Brand saved.', tone: 'success' })
            }}
          >
            <AdminField label="Name">
              <input className="field" required value={editing.name ?? ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </AdminField>
            <AdminField label="Sort order">
              <input type="number" className="field" value={editing.priority ?? 99} onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) })} />
            </AdminField>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="checkbox" checked={editing.active !== false} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              Visible in filters
            </label>
            <button type="submit" className="btn-primary w-full">Save brand</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
