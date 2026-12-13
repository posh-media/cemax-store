import {
  BadgePercent,
  ClipboardList,
  Gauge,
  Image,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Settings,
  Store,
  Tags,
  Users,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/context/auth-context'
import { cx } from '@/lib/format'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: Gauge, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid },
  { to: '/admin/brands', label: 'Brands', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Coupons', icon: BadgePercent },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <item.icon className="size-4" aria-hidden />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function AdminShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Sidebar — desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink p-4 lg:flex">
        <div className="mb-6 px-2">
          <Logo dark to="/" />
        </div>
        <NavItems />
        <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm text-white/60 hover:text-white"
          >
            <Store className="size-4" aria-hidden /> View storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut()
              navigate('/admin/login')
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm text-white/60 hover:text-white"
          >
            <LogOut className="size-4" aria-hidden /> Sign out ({user?.displayName.split(' ')[0]})
          </button>
        </div>
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open admin menu"
            className="grid size-10 place-items-center rounded-md hover:bg-canvas"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <Logo />
        </div>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink/45" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-64 animate-slide-in flex-col bg-ink p-4">
            <div className="mb-6 flex items-center justify-between px-2">
              <Logo dark to="/" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="grid size-9 place-items-center rounded-md text-white/60 hover:text-white"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <NavItems onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
    </div>
  )
}
