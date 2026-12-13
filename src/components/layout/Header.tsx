import {
  BatteryCharging,
  Cable,
  Camera,
  ChevronDown,
  Gamepad2,
  Headphones,
  Heart,
  House,
  Laptop,
  LogOut,
  Menu,
  Package,
  Percent,
  Smartphone,
  Tablet,
  UserRound,
  Watch,
} from 'lucide-react'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { SearchForm } from '@/components/layout/SearchForm'
import { useAuth } from '@/context/auth-context'
import { useCart } from '@/context/cart-context'
import { useWishlist } from '@/context/wishlist-context'
import { cx } from '@/lib/format'
import type { Category } from '@/types'

const ICONS: Record<string, ComponentType<{ className?: string }>> = {
  Smartphone,
  Tablet,
  Laptop,
  Headphones,
  Watch,
  BatteryCharging,
  Cable,
  Gamepad2,
  House,
  Camera,
}

function NavBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-bold leading-[18px] text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function Header({ categories }: { categories: Category[] }) {
  const { itemCount, setDrawerOpen } = useCart()
  const wishlist = useWishlist()
  const { user, isAdmin, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/95 backdrop-blur">
      {/* Top strip */}
      <div className="hidden bg-ink py-1.5 text-[11px] text-white/80 md:block">
        <div className="container-page flex items-center justify-between">
          <p>Free delivery on Lagos orders over ₦100,000 — this December</p>
          <div className="flex items-center gap-4">
            <Link to="/track-order" className="hover:text-white">
              Track order
            </Link>
            <Link to="/help" className="hover:text-white">
              Help
            </Link>
            <a href="tel:08037000001" className="hover:text-white">
              0803 700 0001
            </a>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-page flex h-16 items-center gap-3 md:gap-6">
        <button
          type="button"
          className="grid size-10 place-items-center rounded-md text-ink hover:bg-canvas lg:hidden"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
        >
          <Menu className="size-5" aria-hidden />
        </button>

        <Logo />

        <div className="hidden flex-1 md:block">
          <SearchForm />
        </div>

        <nav className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link
            to="/wishlist"
            className="relative grid size-10 place-items-center rounded-md text-ink hover:bg-canvas"
            aria-label={`Wishlist (${wishlist.ids.length} items)`}
          >
            <Heart className="size-5" aria-hidden />
            <NavBadge count={wishlist.ids.length} />
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative grid size-10 place-items-center rounded-md text-ink hover:bg-canvas"
            aria-label={`Cart (${itemCount} items)`}
          >
            <Package className="size-5" aria-hidden />
            <NavBadge count={itemCount} />
          </button>

          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((open) => !open)}
              className="flex h-10 items-center gap-1.5 rounded-md px-2 text-ink hover:bg-canvas"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
            >
              <UserRound className="size-5" aria-hidden />
              <span className="hidden text-sm font-medium sm:block">
                {user ? user.displayName.split(' ')[0] : 'Account'}
              </span>
              <ChevronDown className="size-3.5 text-muted" aria-hidden />
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 rounded-card border border-line bg-white p-1.5 shadow-pop" role="menu">
                {user ? (
                  <>
                    <p className="px-3 py-2 text-xs text-muted">Signed in as {user.email}</p>
                    <Link to="/account" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-canvas" role="menuitem">
                      <UserRound className="size-4" aria-hidden /> My account
                    </Link>
                    <Link to="/account?tab=orders" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-canvas" role="menuitem">
                      <Package className="size-4" aria-hidden /> My orders
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-brand hover:bg-tint" role="menuitem">
                        <Percent className="size-4" aria-hidden /> Admin dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setAccountOpen(false)
                        await signOut()
                        navigate('/')
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-error hover:bg-error/5"
                      role="menuitem"
                    >
                      <LogOut className="size-4" aria-hidden /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/account" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-canvas" role="menuitem">
                      <UserRound className="size-4" aria-hidden /> Sign in / Register
                    </Link>
                    <Link to="/account?tab=orders" onClick={() => setAccountOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-canvas" role="menuitem">
                      <Package className="size-4" aria-hidden /> Track orders
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Mobile search */}
      <div className="container-page pb-3 md:hidden">
        <SearchForm />
      </div>

      {/* Category nav */}
      <nav className="border-t border-line bg-white" aria-label="Categories">
        <div className="container-page flex items-center gap-1 overflow-x-auto py-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cx(
                'whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium',
                isActive ? 'border-brand text-brand' : 'border-transparent text-ink hover:text-brand',
              )
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/deals"
            className={({ isActive }) =>
              cx(
                'whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold',
                isActive ? 'border-brand text-brand' : 'border-transparent text-brand/90 hover:text-brand',
              )
            }
          >
            Deals
          </NavLink>
          {categories.map((category) => {
            const Icon = ICONS[category.icon ?? ''] ?? Package
            return (
              <NavLink
                key={category.id}
                to={`/shop?category=${category.id}`}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium',
                    isActive
                      ? 'border-brand text-brand'
                      : 'border-transparent text-ink hover:text-brand',
                  )
                }
              >
                <Icon className="size-4" aria-hidden />
                {category.name.replace(' & Wearables', '').replace('Smart Watches', 'Watches')}
              </NavLink>
            )
          })}
        </div>
      </nav>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink/45" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85%] animate-slide-in overflow-y-auto bg-white p-5">
            <div className="mb-5 flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="grid size-9 place-items-center rounded-md text-muted hover:bg-canvas"
              >
                ✕
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              <Link to="/" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-canvas">
                Home
              </Link>
              <Link to="/shop" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-canvas">
                Shop all
              </Link>
              <Link to="/deals" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-semibold text-brand hover:bg-tint">
                Deals
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/shop?category=${category.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm hover:bg-canvas"
                >
                  {category.name}
                </Link>
              ))}
              <hr className="my-2 border-line" />
              <Link to="/track-order" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-canvas">
                Track order
              </Link>
              <Link to="/help" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm hover:bg-canvas">
                Help / FAQ
              </Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2.5 text-sm font-medium text-brand hover:bg-tint">
                  Admin dashboard
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  )
}
