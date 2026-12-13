import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { CartDrawer } from '@/components/layout/CartDrawer'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton'
import { catalogService } from '@/services/catalog.service'
import { settingsService } from '@/services/settings.service'
import { onDbChange } from '@/services/db'
import type { AppSettings, Category } from '@/types'

export function Layout() {
  const [categories, setCategories] = useState<Category[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)

  useEffect(() => {
    const load = () => {
      catalogService.categories.listActive().then(setCategories)
      settingsService.get().then(setSettings)
    }
    load()
    return onDbChange(load)
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <Header categories={categories} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer categories={categories} settings={settings} />
      <CartDrawer />
      <WhatsAppButton />
    </div>
  )
}
