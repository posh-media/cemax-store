import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminField, AdminTable, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { catalogService } from '@/services/catalog.service'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Category } from '@/types'

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [editing, setEditing] = useState<Partial<Category> | null>(null)
  const notify = useToast()

  useEffect(() => {
    const load = () => {
      catalogService.categories.list().then(setCategories)
      productsService.countByCategory().then(setCounts)
    }
    load()
    return onDbChange(load)
  }, [])

  if (categories === null) return <PageLoader label="Loading categories" />

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Categories</h1>
          <p className="text-sm text-muted">{categories.length} categories</p>
        </div>
        <button type="button" className="btn-primary h-10 px-4 text-sm" onClick={() => setEditing({ name: '', active: true, priority: 99 })}>
          <Plus className="size-4" aria-hidden /> New category
        </button>
      </div>

      <AdminTable head={['Name', 'Slug', 'Products', 'Order', 'Active', '']}>
        {categories.map((category) => (
          <tr key={category.id}>
            <td className="px-4 py-3 font-semibold">{category.name}</td>
            <td className="px-4 py-3 text-muted">{category.slug}</td>
            <td className="px-4 py-3">{counts[category.id] ?? 0}</td>
            <td className="px-4 py-3">{category.priority ?? '—'}</td>
            <td className="px-4 py-3">
              <Toggle
                checked={category.active !== false}
                label={`Toggle ${category.name}`}
                onChange={async (next) => {
                  await catalogService.categories.update(category.id, { active: next })
                }}
              />
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-1">
                <button type="button" aria-label={`Edit ${category.name}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink" onClick={() => setEditing({ ...category })}>
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${category.name}`}
                  className="grid size-8 place-items-center rounded-md text-muted hover:bg-error/5 hover:text-error"
                  onClick={async () => {
                    if ((counts[category.id] ?? 0) > 0) {
                      notify({ message: 'Move products out of this category first.', tone: 'warning' })
                      return
                    }
                    await catalogService.categories.remove(category.id)
                    notify({ message: 'Category deleted.', tone: 'info' })
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit category' : 'New category'}>
        {editing && (
          <form
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault()
              if (editing.id) {
                await catalogService.categories.update(editing.id, editing)
              } else {
                await catalogService.categories.create({
                  name: editing.name!.trim(),
                  description: editing.description,
                  image: editing.image,
                  icon: editing.icon,
                  priority: editing.priority,
                  active: editing.active,
                })
              }
              setEditing(null)
              notify({ message: 'Category saved.', tone: 'success' })
            }}
          >
            <AdminField label="Name">
              <input className="field" required value={editing.name ?? ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </AdminField>
            <AdminField label="Description">
              <input className="field" value={editing.description ?? ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </AdminField>
            <AdminField label="Icon (Lucide name, e.g. Smartphone)">
              <input className="field" value={editing.icon ?? ''} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} />
            </AdminField>
            <AdminField label="Image URL">
              <input className="field" value={editing.image ?? ''} onChange={(e) => setEditing({ ...editing, image: e.target.value })} placeholder="/assets/categories/…svg" />
            </AdminField>
            <AdminField label="Sort order">
              <input type="number" className="field" value={editing.priority ?? 99} onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) })} />
            </AdminField>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="checkbox" checked={editing.active !== false} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              Visible on storefront
            </label>
            <button type="submit" className="btn-primary w-full">Save category</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
