import { useEffect, useState } from 'react'
import { AdminField, Toggle } from '@/admin/admin-ui'
import { PageLoader } from '@/components/ui/States'
import { useToast } from '@/context/toast-context'
import { NIGERIAN_STATES } from '@/lib/nigeria'
import { settingsService } from '@/services/settings.service'
import { onDbChange } from '@/services/db'
import type { AppSettings } from '@/types'

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [dirty, setDirty] = useState(false)
  const notify = useToast()

  useEffect(() => {
    const load = () => {
      settingsService.get().then((value) => {
        setSettings(value)
        setDirty(false)
      })
    }
    load()
    return onDbChange(load)
  }, [])

  if (settings === null) return <PageLoader label="Loading settings" />

  const patch = (next: Partial<AppSettings>) => {
    setSettings({ ...settings, ...next })
    setDirty(true)
  }

  const patchFee = (state: string, fee: number | undefined) => {
    const byState = { ...(settings.deliveryFees.byState ?? {}) }
    if (fee === undefined) delete byState[state]
    else byState[state] = fee
    patch({ deliveryFees: { ...settings.deliveryFees, byState } })
  }

  const save = async () => {
    await settingsService.update(settings)
    notify({ message: 'Settings saved — storefront updated.', tone: 'success' })
    setDirty(false)
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Store settings</h1>
          <p className="text-sm text-muted">Contact details, delivery fees and pickup options.</p>
        </div>
        <button type="button" className="btn-primary h-10 px-5 text-sm" disabled={!dirty} onClick={save}>
          {dirty ? 'Save changes' : 'Saved'}
        </button>
      </div>

      <section className="card mb-5 space-y-4 p-5">
        <h2 className="text-base font-bold">Store info</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Store name">
            <input className="field" value={settings.storeName} onChange={(e) => patch({ storeName: e.target.value })} />
          </AdminField>
          <AdminField label="Announcement bar text">
            <input className="field" value={settings.promoText ?? ''} onChange={(e) => patch({ promoText: e.target.value })} placeholder="Shown above the header" />
          </AdminField>
          <AdminField label="Support email">
            <input type="email" className="field" value={settings.supportEmail} onChange={(e) => patch({ supportEmail: e.target.value })} />
          </AdminField>
          <AdminField label="Support phone">
            <input className="field" value={settings.supportPhone} onChange={(e) => patch({ supportPhone: e.target.value })} />
          </AdminField>
          <AdminField label="WhatsApp number" hint="International format, digits only (e.g. 2348012345678). Powers the floating button.">
            <input className="field" value={settings.whatsappNumber ?? ''} onChange={(e) => patch({ whatsappNumber: e.target.value })} />
          </AdminField>
        </div>
        <h3 className="text-sm font-bold">Social links</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {(['facebook', 'instagram', 'x', 'tiktok'] as const).map((key) => (
            <AdminField key={key} label={key === 'x' ? 'X (Twitter)' : key[0]!.toUpperCase() + key.slice(1)}>
              <input
                className="field"
                value={settings.social?.[key] ?? ''}
                onChange={(e) => patch({ social: { ...(settings.social ?? {}), [key]: e.target.value } })}
                placeholder="https://…"
              />
            </AdminField>
          ))}
        </div>
      </section>

      <section className="card mb-5 space-y-4 p-5">
        <h2 className="text-base font-bold">Delivery</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField label="Default fee (₦)" hint="Used when a state has no specific fee.">
            <input
              type="number"
              min="0"
              className="field"
              value={settings.deliveryFees.defaultFee}
              onChange={(e) => patch({ deliveryFees: { ...settings.deliveryFees, defaultFee: Number(e.target.value) } })}
            />
          </AdminField>
          <AdminField label="Other-states fee (₦)">
            <input
              type="number"
              min="0"
              className="field"
              value={settings.deliveryFees.otherStatesFee ?? ''}
              onChange={(e) => patch({ deliveryFees: { ...settings.deliveryFees, otherStatesFee: e.target.value ? Number(e.target.value) : undefined } })}
            />
          </AdminField>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Per-state fees (₦)</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {NIGERIAN_STATES.map((state) => (
              <label key={state} className="flex flex-col gap-0.5 text-xs">
                <span className="text-muted">{state}</span>
                <input
                  type="number"
                  min="0"
                  className="field h-9 px-2 text-sm"
                  placeholder={String(settings.deliveryFees.otherStatesFee ?? settings.deliveryFees.defaultFee)}
                  value={settings.deliveryFees.byState?.[state] ?? ''}
                  onChange={(e) => patchFee(state, e.target.value ? Number(e.target.value) : undefined)}
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Store pickup</h2>
          <Toggle
            checked={settings.pickup.enabled}
            label="Enable pickup"
            onChange={(next) => patch({ pickup: { ...settings.pickup, enabled: next } })}
          />
        </div>
        {settings.pickup.enabled && (
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Location name">
              <input className="field" value={settings.pickup.locationName ?? ''} onChange={(e) => patch({ pickup: { ...settings.pickup, locationName: e.target.value } })} />
            </AdminField>
            <AdminField label="Phone">
              <input className="field" value={settings.pickup.phone ?? ''} onChange={(e) => patch({ pickup: { ...settings.pickup, phone: e.target.value } })} />
            </AdminField>
            <AdminField label="Address" className="sm:col-span-2">
              <input className="field" value={settings.pickup.address ?? ''} onChange={(e) => patch({ pickup: { ...settings.pickup, address: e.target.value } })} />
            </AdminField>
            <AdminField label="Instructions" className="sm:col-span-2">
              <textarea className="field min-h-16" value={settings.pickup.instructions ?? ''} onChange={(e) => patch({ pickup: { ...settings.pickup, instructions: e.target.value } })} />
            </AdminField>
          </div>
        )}
      </section>
    </div>
  )
}
