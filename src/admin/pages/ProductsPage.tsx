import { ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AdminField, AdminTable, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, PageLoader, Spinner } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { categoryName } from '@/data/categories'
import { formatNaira, slugify, cx } from '@/lib/format'
import { stockStatusFromCount } from '@/lib/constants'
import { catalogService } from '@/services/catalog.service'
import { productsService } from '@/services/products.service'
import { uploadsService } from '@/services/uploads.service'
import { onDbChange } from '@/services/db'
import type { Brand, Category, Product, VariantGroup } from '@/types'

interface Draft {
  name: string
  categoryId: string
  brandId: string
  summary: string
  description: string
  price: string
  originalPrice: string
  stock: string
  sku: string
  images: string[]
  specifications: { label: string; value: string }[]
  variantGroups: VariantGroup[]
  featured: boolean
  trending: boolean
  bestSeller: boolean
  flashSale: boolean
  flashSalePrice: string
  flashSaleEndsAt: string
  status: 'published' | 'draft'
}

const emptyDraft = (categoryId: string, brandId: string): Draft => ({
  name: '',
  categoryId,
  brandId,
  summary: '',
  description: '',
  price: '',
  originalPrice: '',
  stock: '10',
  sku: '',
  images: ['/assets/products/custom-upload.svg'],
  specifications: [],
  variantGroups: [],
  featured: false,
  trending: false,
  bestSeller: false,
  flashSale: false,
  flashSalePrice: '',
  flashSaleEndsAt: '',
  status: 'published',
})

const toDraft = (product: Product): Draft => ({
  name: product.name,
  categoryId: product.categoryId,
  brandId: product.brandId ?? '',
  summary: product.summary ?? '',
  description: product.description ?? '',
  price: String(product.price),
  originalPrice: product.originalPrice ? String(product.originalPrice) : '',
  stock: String(product.stock),
  sku: product.sku ?? '',
  images: [...product.images],
  specifications: [...(product.specifications ?? [])],
  variantGroups: structuredClone(product.variantGroups ?? []),
  featured: !!product.featured,
  trending: !!product.trending,
  bestSeller: !!product.bestSeller,
  flashSale: !!product.flashSale,
  flashSalePrice: product.flashSalePrice ? String(product.flashSalePrice) : '',
  flashSaleEndsAt: product.flashSaleEndsAt?.slice(0, 16) ?? '',
  status: product.status,
})

function ProductForm({
  initial,
  categories,
  brands,
  onClose,
}: {
  initial: { id?: string; draft: Draft }
  categories: Category[]
  brands: Brand[]
  onClose(saved: boolean): void
}) {
  const [draft, setDraft] = useState<Draft>(initial.draft)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const notify = useToast()
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const validate = () => {
    const errs: Record<string, string> = {}
    if (draft.name.trim().length < 3) errs.name = 'Enter a product name.'
    if (!draft.categoryId) errs.categoryId = 'Choose a category.'
    const price = Number(draft.price)
    if (!Number.isFinite(price) || price <= 0) errs.price = 'Enter a valid price.'
    if (draft.originalPrice && Number(draft.originalPrice) <= price)
      errs.originalPrice = 'Must exceed the selling price.'
    if (!Number.isInteger(Number(draft.stock)) || Number(draft.stock) < 0)
      errs.stock = 'Enter a whole number ≥ 0.'
    if (draft.flashSale && (!draft.flashSalePrice || Number(draft.flashSalePrice) <= 0))
      errs.flashSalePrice = 'Set a flash price.'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const save = async () => {
    if (!validate()) return
    setSaving(true)
    const price = Number(draft.price)
    const payload: Omit<Product, 'id' | 'createdAt'> = {
      slug: slugify(draft.name),
      name: draft.name.trim(),
      categoryId: draft.categoryId,
      brandId: draft.brandId || undefined,
      summary: draft.summary.trim() || undefined,
      description: draft.description.trim() || undefined,
      price,
      originalPrice: draft.originalPrice ? Number(draft.originalPrice) : undefined,
      images: draft.images.length > 0 ? draft.images : ['/assets/products/custom-upload.svg'],
      specifications: draft.specifications.filter((s) => s.label.trim() && s.value.trim()),
      variantGroups: draft.variantGroups
        .map((group) => ({
          name: group.name.trim(),
          options: group.options.filter((o) => o.label.trim()),
        }))
        .filter((group) => group.name && group.options.length > 0),
      stock: Number(draft.stock),
      sku: draft.sku.trim() || undefined,
      featured: draft.featured,
      trending: draft.trending,
      bestSeller: draft.bestSeller,
      flashSale: draft.flashSale,
      flashSalePrice: draft.flashSale ? Number(draft.flashSalePrice) : undefined,
      flashSaleEndsAt:
        draft.flashSale && draft.flashSaleEndsAt
          ? new Date(draft.flashSaleEndsAt).toISOString()
          : undefined,
      status: draft.status,
    }
    if (initial.id) {
      await productsService.update(initial.id, payload)
      notify({ message: 'Product updated.', tone: 'success' })
    } else {
      await productsService.create(payload)
      notify({ message: 'Product created.', tone: 'success' })
    }
    setSaving(false)
    onClose(true)
  }

  const upload = async (file: File) => {
    setUploading(true)
    try {
      const url = await uploadsService.uploadImage(file)
      set('images', [...draft.images.filter((i) => !i.startsWith('/assets/products/custom-upload')), url])
    } catch (err) {
      notify({ message: err instanceof Error ? err.message : 'Upload failed.', tone: 'error' })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal open onClose={() => onClose(false)} title={initial.id ? 'Edit product' : 'New product'} wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminField label="Name" error={errors.name} className="sm:col-span-2">
          <input className={cx('field', errors.name && 'field-invalid')} value={draft.name} onChange={(e) => set('name', e.target.value)} />
        </AdminField>
        <AdminField label="Category" error={errors.categoryId}>
          <select className="field" value={draft.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
            <option value="">Choose…</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Brand">
          <select className="field" value={draft.brandId} onChange={(e) => set('brandId', e.target.value)}>
            <option value="">No brand</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Summary" className="sm:col-span-2">
          <input className="field" value={draft.summary} onChange={(e) => set('summary', e.target.value)} placeholder="One-line pitch shown on cards" />
        </AdminField>
        <AdminField label="Description" className="sm:col-span-2">
          <textarea className="field min-h-24" value={draft.description} onChange={(e) => set('description', e.target.value)} />
        </AdminField>

        <AdminField label="Price (₦)" error={errors.price}>
          <input type="number" min="0" className={cx('field', errors.price && 'field-invalid')} value={draft.price} onChange={(e) => set('price', e.target.value)} />
        </AdminField>
        <AdminField label="Was price (₦, optional)" error={errors.originalPrice}>
          <input type="number" min="0" className={cx('field', errors.originalPrice && 'field-invalid')} value={draft.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} />
        </AdminField>
        <AdminField label="Stock" error={errors.stock}>
          <input type="number" min="0" className={cx('field', errors.stock && 'field-invalid')} value={draft.stock} onChange={(e) => set('stock', e.target.value)} />
        </AdminField>
        <AdminField label="SKU">
          <input className="field" value={draft.sku} onChange={(e) => set('sku', e.target.value)} />
        </AdminField>

        {/* Images — plain div (file-input label can't nest inside AdminField's <label>) */}
        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Images</span>
          <div className="flex flex-wrap items-center gap-2">
            {draft.images.map((src, i) => (
              <span key={i} className="relative">
                <img src={src} alt="" className="size-16 rounded-md border border-line bg-canvas object-cover" />
                {draft.images.length > 1 && (
                  <button
                    type="button"
                    onClick={() => set('images', draft.images.filter((_, j) => j !== i))}
                    aria-label="Remove image"
                    className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-error text-white"
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                )}
              </span>
            ))}
            <label className={cx('grid size-16 cursor-pointer place-items-center rounded-md border border-dashed border-line text-muted hover:border-brand hover:text-brand', uploading && 'opacity-50')}>
              {uploading ? <Spinner /> : <ImagePlus className="size-5" aria-hidden />}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void upload(file)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          <p className="mt-1 text-[11px] text-muted">Upload a photo or keep the generated placeholder.</p>
        </div>

        {/* Specifications */}
        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Specifications</span>
          <div className="space-y-2">
            {draft.specifications.map((specification, i) => (
              <div key={i} className="flex gap-2">
                <input className="field h-9 w-40" placeholder="Label" value={specification.label} onChange={(e) => set('specifications', draft.specifications.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)))} />
                <input className="field h-9 flex-1" placeholder="Value" value={specification.value} onChange={(e) => set('specifications', draft.specifications.map((s, j) => (j === i ? { ...s, value: e.target.value } : s)))} />
                <button type="button" className="text-muted hover:text-error" aria-label="Remove spec" onClick={() => set('specifications', draft.specifications.filter((_, j) => j !== i))}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={() => set('specifications', [...draft.specifications, { label: '', value: '' }])}>
              + Add specification
            </button>
          </div>
        </div>

        {/* Variant groups */}
        <div className="sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">Variants (e.g. Storage, Colour)</span>
          <div className="space-y-3">
            {draft.variantGroups.map((group, gi) => (
              <div key={gi} className="rounded-card border border-line p-3">
                <div className="flex items-center gap-2">
                  <input className="field h-9 w-44" placeholder="Group name" value={group.name} onChange={(e) => set('variantGroups', draft.variantGroups.map((g, j) => (j === gi ? { ...g, name: e.target.value } : g)))} />
                  <button type="button" className="ml-auto text-muted hover:text-error" aria-label="Remove group" onClick={() => set('variantGroups', draft.variantGroups.filter((_, j) => j !== gi))}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="mt-2 space-y-1.5">
                  {group.options.map((option, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input className="field h-9 flex-1" placeholder="Option label" value={option.label} onChange={(e) => set('variantGroups', draft.variantGroups.map((g, j) => (j === gi ? { ...g, options: g.options.map((o, k) => (k === oi ? { ...o, label: e.target.value } : o)) } : g)))} />
                      <input className="field h-9 w-32" type="number" min="0" placeholder="+₦ (optional)" value={option.priceDelta ?? ''} onChange={(e) => set('variantGroups', draft.variantGroups.map((g, j) => (j === gi ? { ...g, options: g.options.map((o, k) => (k === oi ? { ...o, priceDelta: e.target.value ? Number(e.target.value) : undefined } : o)) } : g)))} />
                      <button type="button" className="text-muted hover:text-error" aria-label="Remove option" onClick={() => set('variantGroups', draft.variantGroups.map((g, j) => (j === gi ? { ...g, options: g.options.filter((_, k) => k !== oi) } : g)))}>
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                  <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={() => set('variantGroups', draft.variantGroups.map((g, j) => (j === gi ? { ...g, options: [...g.options, { label: '' }] } : g)))}>
                    + Add option
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="text-xs font-semibold text-brand hover:underline" onClick={() => set('variantGroups', [...draft.variantGroups, { name: '', options: [{ label: '' }] }])}>
              + Add variant group
            </button>
          </div>
        </div>

        {/* Flags */}
        <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-4">
          {([
            ['featured', 'Featured'],
            ['trending', 'Trending'],
            ['bestSeller', 'Best seller'],
            ['flashSale', 'Flash sale'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2.5 text-sm">
              {label}
              <Toggle checked={draft[key]} onChange={(v) => set(key, v)} label={label} />
            </label>
          ))}
        </div>
        {draft.flashSale && (
          <>
            <AdminField label="Flash price (₦)" error={errors.flashSalePrice}>
              <input type="number" min="0" className={cx('field', errors.flashSalePrice && 'field-invalid')} value={draft.flashSalePrice} onChange={(e) => set('flashSalePrice', e.target.value)} />
            </AdminField>
            <AdminField label="Flash sale ends">
              <input type="datetime-local" className="field" value={draft.flashSaleEndsAt} onChange={(e) => set('flashSaleEndsAt', e.target.value)} />
            </AdminField>
          </>
        )}
        <AdminField label="Status">
          <select className="field" value={draft.status} onChange={(e) => set('status', e.target.value as 'published' | 'draft')}>
            <option value="published">Published (visible in store)</option>
            <option value="draft">Draft (hidden)</option>
          </select>
        </AdminField>
      </div>

      <div className="mt-5 flex gap-2">
        <button type="button" className="btn-primary flex-1" onClick={save} disabled={saving}>
          {saving ? <Spinner /> : initial.id ? 'Save changes' : 'Create product'}
        </button>
        <button type="button" className="btn-outline px-5" onClick={() => onClose(false)}>Cancel</button>
      </div>
    </Modal>
  )
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'published' | 'draft' | 'low'>('all')
  const [editor, setEditor] = useState<{ id?: string; draft: Draft } | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const notify = useToast()

  useEffect(() => {
    const load = () => {
      productsService.listAll().then(setProducts)
      catalogService.categories.list().then(setCategories)
      catalogService.brands.listAll().then(setBrands)
    }
    load()
    return onDbChange(load)
  }, [])

  // Deep link from dashboard "Restock" (?edit=<id>) opens the form without an effect.
  const editParam = searchParams.get('edit')
  const paramTarget = editParam ? products?.find((p) => p.id === editParam) : undefined
  const activeEditor =
    editor ?? (paramTarget ? { id: paramTarget.id, draft: toDraft(paramTarget) } : null)
  const closeEditor = () => {
    setEditor(null)
    if (editParam) setSearchParams({}, { replace: true })
  }

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (products ?? []).filter((product) => {
      if (filter === 'published' && product.status !== 'published') return false
      if (filter === 'draft' && product.status !== 'draft') return false
      if (filter === 'low' && product.stock > 5) return false
      return !q || product.name.toLowerCase().includes(q) || (product.sku ?? '').toLowerCase().includes(q)
    })
  }, [products, search, filter])

  if (products === null) return <PageLoader label="Loading products" />

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Products</h1>
          <p className="text-sm text-muted">{products.length} total</p>
        </div>
        <button
          type="button"
          className="btn-primary h-10 px-4 text-sm"
          onClick={() => setEditor({ draft: emptyDraft(categories[0]?.id ?? '', brands[0]?.id ?? '') })}
        >
          <Plus className="size-4" aria-hidden /> New product
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            className="field h-10 w-64 pl-9"
            placeholder="Search name or SKU…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
          />
        </div>
        <div className="flex gap-1">
          {(['all', 'published', 'draft', 'low'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cx(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize',
                filter === f ? 'bg-ink text-white' : 'bg-white text-muted border border-line hover:text-ink',
              )}
            >
              {f === 'low' ? 'Low stock' : f}
            </button>
          ))}
        </div>
      </div>

      <AdminTable
        head={['Product', 'Category', 'Price', 'Stock', 'Status', '']}
        empty={visible.length === 0 ? <EmptyState title="No products match" body="Adjust the search or filters." /> : undefined}
      >
        {visible.map((product) => (
          <tr key={product.id} className="align-middle">
            <td className="px-4 py-3">
              <div className="flex items-center gap-3">
                <img src={product.images[0]} alt="" className="size-11 rounded-md border border-line bg-canvas object-cover" />
                <div className="min-w-0">
                  <p className="max-w-56 truncate font-semibold text-ink">{product.name}</p>
                  <p className="text-xs text-muted">{product.sku ?? product.id}</p>
                </div>
              </div>
            </td>
            <td className="px-4 py-3 text-muted">{categoryName(product.categoryId)}</td>
            <td className="px-4 py-3 font-semibold">{formatNaira(product.price)}</td>
            <td className="px-4 py-3">
              <span className={cx('font-semibold', product.stock === 0 ? 'text-error' : product.stock <= 5 ? 'text-[#b07600]' : 'text-ink')}>
                {product.stock}
              </span>
              <span className="block text-[10px] text-muted">{stockStatusFromCount(product.stock).replace(/_/g, ' ')}</span>
            </td>
            <td className="px-4 py-3">
              <button
                type="button"
                onClick={async () => {
                  await productsService.setStatus(product.id, product.status === 'published' ? 'draft' : 'published')
                }}
                className={cx('chip', product.status === 'published' ? 'bg-success/10 text-success' : 'bg-ink/10 text-muted')}
                title="Toggle publish"
              >
                {product.status}
              </button>
            </td>
            <td className="px-4 py-3">
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  aria-label={`Edit ${product.name}`}
                  className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink"
                  onClick={() => setEditor({ id: product.id, draft: toDraft(product) })}
                >
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${product.name}`}
                  className="grid size-8 place-items-center rounded-md text-muted hover:bg-error/5 hover:text-error"
                  onClick={() => setDeleting(product)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </AdminTable>

      {activeEditor && (
        <ProductForm
          initial={activeEditor}
          categories={categories}
          brands={brands}
          onClose={closeEditor}
        />
      )}

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="Delete product?">
        {deleting && (
          <div>
            <p className="text-sm text-muted">
              <strong className="text-ink">{deleting.name}</strong> will be removed from the store.
              Existing orders keep their item snapshot.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                className="btn-primary flex-1 !bg-error hover:!bg-error/90"
                onClick={async () => {
                  await productsService.remove(deleting.id)
                  setDeleting(null)
                  notify({ message: 'Product deleted.', tone: 'info' })
                }}
              >
                Delete product
              </button>
              <button type="button" className="btn-outline px-5" onClick={() => setDeleting(null)}>
                Keep it
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
