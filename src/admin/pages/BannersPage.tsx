import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AdminField, Toggle } from '@/admin/admin-ui'
import { Modal } from '@/components/ui/Modal'
import { PageLoader } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { catalogService } from '@/services/catalog.service'
import { onDbChange } from '@/services/db'
import type { Banner } from '@/types'

interface Draft {
  id?: string
  title: string
  subtitle: string
  badge: string
  ctaLabel: string
  linkUrl: string
  accent: string
  active: boolean
}

const toDraft = (banner: Banner): Draft => ({
  id: banner.id,
  title: banner.title,
  subtitle: banner.subtitle ?? '',
  badge: banner.badge ?? '',
  ctaLabel: banner.ctaLabel ?? 'Shop now',
  linkUrl: banner.linkUrl ?? '/shop',
  accent: banner.accent ?? '#2563eb',
  active: banner.active !== false,
})

const blankDraft: Draft = {
  title: '',
  subtitle: '',
  badge: '',
  ctaLabel: 'Shop now',
  linkUrl: '/shop',
  accent: '#2563eb',
  active: true,
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[] | null>(null)
  const [editing, setEditing] = useState<Draft | null>(null)
  const notify = useToast()

  useEffect(() => {
    const load = () => catalogService.banners.list().then(setBanners)
    load()
    return onDbChange(load)
  }, [])

  if (banners === null) return <PageLoader label="Loading banners" />

  const move = async (banner: Banner, delta: -1 | 1) => {
    const ordered = [...banners].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
    const index = ordered.findIndex((b) => b.id === banner.id)
    const swap = ordered[index + delta]
    if (!swap) return
    await catalogService.banners.update(banner.id, { priority: swap.priority ?? 99 })
    await catalogService.banners.update(swap.id, { priority: banner.priority ?? 99 })
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Hero banners</h1>
          <p className="text-sm text-muted">Slides shown in the homepage carousel, in priority order.</p>
        </div>
        <button type="button" className="btn-primary h-10 px-4 text-sm" onClick={() => setEditing({ ...blankDraft })}>
          <Plus className="size-4" aria-hidden /> New slide
        </button>
      </div>

      <div className="space-y-3">
        {banners.map((banner, index) => (
          <div key={banner.id} className="card flex items-center gap-4 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-md text-sm font-bold text-white" style={{ background: banner.accent ?? '#334155' }}>
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {banner.title}
                {banner.badge && <span className="chip ml-2 bg-brand/10 text-brand">{banner.badge}</span>}
                {banner.active === false && <span className="chip ml-2 bg-ink/10 text-muted">hidden</span>}
              </p>
              <p className="truncate text-sm text-muted">{banner.subtitle}</p>
              <p className="text-xs text-muted">→ {banner.linkUrl ?? '/'}</p>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Move up" disabled={index === 0} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas disabled:opacity-30" onClick={() => move(banner, -1)}>
                <ArrowUp className="size-4" aria-hidden />
              </button>
              <button type="button" aria-label="Move down" disabled={index === banners.length - 1} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas disabled:opacity-30" onClick={() => move(banner, 1)}>
                <ArrowDown className="size-4" aria-hidden />
              </button>
              <Toggle checked={banner.active !== false} label={`Toggle ${banner.title}`} onChange={(next) => catalogService.banners.update(banner.id, { active: next })} />
              <button type="button" aria-label={`Edit ${banner.title}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink" onClick={() => setEditing(toDraft(banner))}>
                <Pencil className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                aria-label={`Delete ${banner.title}`}
                className="grid size-8 place-items-center rounded-md text-muted hover:bg-error/5 hover:text-error"
                onClick={async () => {
                  await catalogService.banners.remove(banner.id)
                  notify({ message: 'Slide deleted.', tone: 'info' })
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit slide' : 'New slide'}>
        {editing && (
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault()
              const patch: Omit<Banner, 'id'> = {
                title: editing.title.trim(),
                subtitle: editing.subtitle.trim() || undefined,
                badge: editing.badge.trim() || undefined,
                ctaLabel: editing.ctaLabel.trim() || 'Shop now',
                linkUrl: editing.linkUrl.trim() || '/shop',
                accent: editing.accent,
                active: editing.active,
              }
              if (editing.id) await catalogService.banners.update(editing.id, patch)
              else await catalogService.banners.create({ ...patch, priority: (banners.at(-1)?.priority ?? 0) + 10 })
              setEditing(null)
              notify({ message: 'Slide saved.', tone: 'success' })
            }}
          >
            <AdminField label="Title" className="sm:col-span-2">
              <input className="field" required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </AdminField>
            <AdminField label="Subtitle" className="sm:col-span-2">
              <input className="field" value={editing.subtitle} onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })} />
            </AdminField>
            <AdminField label="Badge">
              <input className="field" value={editing.badge} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} placeholder="e.g. Flash Sale" />
            </AdminField>
            <AdminField label="Accent colour">
              <div className="flex items-center gap-2">
                <input type="color" value={editing.accent} onChange={(e) => setEditing({ ...editing, accent: e.target.value })} className="size-10 cursor-pointer rounded-md border border-line" aria-label="Accent colour" />
                <input className="field flex-1 font-mono" value={editing.accent} onChange={(e) => setEditing({ ...editing, accent: e.target.value })} />
              </div>
            </AdminField>
            <AdminField label="Button label">
              <input className="field" value={editing.ctaLabel} onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })} />
            </AdminField>
            <AdminField label="Link">
              <input className="field" value={editing.linkUrl} onChange={(e) => setEditing({ ...editing, linkUrl: e.target.value })} placeholder="/shop or /product/…" />
            </AdminField>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} />
              Visible on storefront
            </label>
            <button type="submit" className="btn-primary sm:col-span-2">Save slide</button>
          </form>
        )}
      </Modal>
    </div>
  )
}
