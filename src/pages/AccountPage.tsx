import { Eye, EyeOff, Heart, LogOut, MapPin, Package, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, PageLoader, Spinner } from '@/components/ui/States'
import { useAuth } from '@/context/auth-context'
import { useToast } from '@/context/toast-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, formatDateTime, formatNaira, initials } from '@/lib/format'
import { NIGERIAN_LGAS, NIGERIAN_STATES } from '@/lib/nigeria'
import { ordersService } from '@/services/orders.service'
import type { Address, Order } from '@/types'

const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: 'bg-[#b07600]/10 text-[#b07600]',
  paid: 'bg-blue-600/10 text-blue-700',
  processing: 'bg-blue-600/10 text-blue-700',
  shipped: 'bg-violet-600/10 text-violet-700',
  delivered: 'bg-success/10 text-success',
  cancelled: 'bg-ink/10 text-muted',
  refunded: 'bg-error/10 text-error',
}

export function OrderStatusChip({ status }: { status: string }) {
  return (
    <span className={cx('chip capitalize', ORDER_STATUS_STYLES[status] ?? 'bg-ink/10 text-muted')}>
      {status}
    </span>
  )
}

// ------------------------------------------------------------------ Sign in
function AuthCard() {
  const { signIn, signUp, sendPasswordReset, loading } = useAuth()
  const notify = useToast()
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      if (mode === 'forgot') {
        await sendPasswordReset(email)
        setResetSent(true)
        return
      }
      if (mode === 'signup') {
        if (name.trim().length < 2) return setError('Enter your full name.')
        if (password.length < 8) return setError('Password must be at least 8 characters.')
        await signUp(name, email, password)
        notify({ message: `Welcome to Cemax, ${name.split(' ')[0]}!`, tone: 'success' })
      } else {
        await signIn(email, password)
        notify({ message: 'Signed in — welcome back!', tone: 'success' })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-6 sm:p-8">
        <h1 className="text-xl font-extrabold text-ink">
          {mode === 'signin' ? 'Sign in to Cemax' : mode === 'signup' ? 'Create your account' : 'Reset password'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {mode === 'forgot'
            ? 'We\'ll send a reset link to your email.'
            : 'Track orders, save addresses and check out faster.'}
        </p>

        {resetSent ? (
          <div className="mt-5 rounded-card bg-success/5 p-4 text-sm text-success">
            If an account exists for <strong>{email}</strong>, a reset link is on its way.
            <button type="button" className="mt-3 block font-semibold text-ink hover:underline" onClick={() => { setResetSent(false); setMode('signin') }}>
              Back to sign in
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === 'signup' && (
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Full name</span>
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Email</span>
              <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            {mode !== 'forgot' && (
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Password</span>
                <span className="relative block">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="field pr-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1 grid size-9 place-items-center rounded-md text-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                  </button>
                </span>
              </label>
            )}
            {error && <p className="text-sm text-error" role="alert">{error}</p>}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? <Spinner /> : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          {mode === 'signin' && (
            <>
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => setMode('forgot')}>
                Forgot password?
              </button>
              <button type="button" className="font-medium text-brand hover:underline" onClick={() => setMode('signup')}>
                Create an account
              </button>
            </>
          )}
          {mode === 'signup' && (
            <button type="button" className="font-medium text-brand hover:underline" onClick={() => setMode('signin')}>
              Already have an account? Sign in
            </button>
          )}
          {mode === 'forgot' && !resetSent && (
            <button type="button" className="font-medium text-brand hover:underline" onClick={() => setMode('signin')}>
              Back to sign in
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        Demo accounts — customer: ada@example.com / Customer123! · admin: admin@cemax.store / CemaxAdmin123!
      </p>
    </div>
  )
}

// ------------------------------------------------------------------ Orders
function OrdersTab({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <EmptyState
        icon={<Package className="size-7" aria-hidden />}
        title="No orders yet"
        body="Your orders will appear here once you check out."
        action={<Link to="/shop" className="btn-primary mt-2 h-10 px-4 text-sm">Start shopping</Link>}
      />
    )
  }
  return (
    <ul className="space-y-3">
      {orders.map((order) => (
        <li key={order.id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-ink">{order.orderNumber}</p>
              <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
            </div>
            <OrderStatusChip status={order.orderStatus} />
          </div>
          <div className="mt-3 flex items-center gap-2 overflow-x-auto">
            {order.items.map((item, i) => (
              <img
                key={i}
                src={item.image}
                alt={item.name}
                title={`${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ''}`}
                className="size-12 shrink-0 rounded-md border border-line bg-canvas object-cover"
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">{order.items.reduce((s, i) => s + i.quantity, 0)} item(s)</span>
            <span className="font-extrabold text-ink">{formatNaira(order.total)}</span>
          </div>
          {order.timeline && order.timeline.length > 0 && (
            <ol className="mt-3 space-y-2 border-t border-line pt-3">
              {[...order.timeline].reverse().slice(0, 3).map((entry, i) => (
                <li key={i} className="flex items-start gap-2.5 text-xs">
                  <span className={cx('mt-0.5 size-2 shrink-0 rounded-full', i === 0 ? 'bg-brand' : 'bg-line')} />
                  <span>
                    <span className="font-semibold text-ink">{entry.label}</span>
                    <span className="ml-1.5 text-muted">{formatDateTime(entry.at)}</span>
                    {entry.description && <span className="block text-muted">{entry.description}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ul>
  )
}

// --------------------------------------------------------------- Addresses
const emptyAddress = (): Address => ({
  id: '',
  label: 'Home',
  fullName: '',
  phone: '',
  line1: '',
  city: '',
  state: 'Lagos',
  isDefault: false,
})

function AddressesTab() {
  const { user, saveAddress, removeAddress } = useAuth()
  const notify = useToast()
  const [editing, setEditing] = useState<Address | null>(null)
  const addresses = user?.addresses ?? []
  const lgas = NIGERIAN_LGAS[editing?.state ?? ''] ?? []

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-ink">Saved addresses</h2>
        <button type="button" className="btn-outline h-9 px-3 text-sm" onClick={() => setEditing(emptyAddress())}>
          <Plus className="size-4" aria-hidden /> Add address
        </button>
      </div>
      {addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="size-7" aria-hidden />}
          title="No saved addresses"
          body="Save a delivery address to check out faster."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="chip bg-canvas text-ink">{address.label ?? 'Address'}</span>
                {address.isDefault && <span className="chip bg-tint text-brand">Default</span>}
              </div>
              <p className="mt-3 text-sm font-semibold">{address.fullName}</p>
              <p className="mt-0.5 text-sm text-muted">
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ''}
                <br />
                {address.lga ? `${address.lga}, ` : ''}{address.city}, {address.state}
                <br />
                {address.phone}
              </p>
              <div className="mt-3 flex gap-2 border-t border-line pt-3">
                <button type="button" className="flex items-center gap-1 text-xs font-medium text-brand hover:underline" onClick={() => setEditing({ ...address })}>
                  <Pencil className="size-3.5" aria-hidden /> Edit
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs font-medium text-error hover:underline"
                  onClick={async () => {
                    await removeAddress(address.id)
                    notify({ message: 'Address removed.', tone: 'info' })
                  }}
                >
                  <Trash2 className="size-3.5" aria-hidden /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit address' : 'New address'}>
        {editing && (
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={async (event) => {
              event.preventDefault()
              await saveAddress(editing)
              setEditing(null)
              notify({ message: 'Address saved.', tone: 'success' })
            }}
          >
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Label</span>
              <select className="field" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })}>
                <option>Home</option><option>Office</option><option>Other</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Full name</span>
              <input className="field" required value={editing.fullName} onChange={(e) => setEditing({ ...editing, fullName: e.target.value })} />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm font-medium">Street address</span>
              <input className="field" required value={editing.line1} onChange={(e) => setEditing({ ...editing, line1: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">State</span>
              <select className="field" value={editing.state} onChange={(e) => setEditing({ ...editing, state: e.target.value, lga: '' })}>
                {NIGERIAN_STATES.map((state) => <option key={state}>{state}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">LGA / City</span>
              {lgas.length > 0 ? (
                <select className="field" value={editing.lga ?? ''} onChange={(e) => setEditing({ ...editing, lga: e.target.value })}>
                  <option value="">Select LGA</option>
                  {lgas.map((lga) => <option key={lga}>{lga}</option>)}
                </select>
              ) : (
                <input className="field" required value={editing.city} onChange={(e) => setEditing({ ...editing, city: e.target.value })} placeholder="City or town" />
              )}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">City</span>
              <input className="field" required value={editing.city} onChange={(e) => setEditing({ ...editing, city: e.target.value })} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Phone</span>
              <input className="field" required value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="checkbox" checked={editing.isDefault ?? false} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} />
              Set as default address
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary h-10 flex-1 text-sm">Save address</button>
              <button type="button" className="btn-outline h-10 px-4 text-sm" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------- Profile
function ProfileTab() {
  const { user, updateProfile } = useAuth()
  const notify = useToast()
  const [name, setName] = useState(user?.displayName ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [saving, setSaving] = useState(false)
  if (!user) return null
  return (
    <form
      className="card max-w-lg p-5"
      onSubmit={async (event) => {
        event.preventDefault()
        setSaving(true)
        await updateProfile({ displayName: name.trim(), phone: phone.trim() })
        setSaving(false)
        notify({ message: 'Profile updated.', tone: 'success' })
      }}
    >
      <div className="flex items-center gap-4">
        <span className="grid size-14 place-items-center rounded-full bg-tint text-lg font-extrabold text-brand">
          {initials(user.displayName)}
        </span>
        <div>
          <p className="font-bold text-ink">{user.displayName}</p>
          <p className="text-sm text-muted">{user.email} · {user.role}</p>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Full name</span>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Phone</span>
          <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 123 4567" />
        </label>
      </div>
      <button type="submit" className="btn-primary mt-4 h-10 px-5 text-sm" disabled={saving}>
        {saving ? <Spinner /> : 'Save changes'}
      </button>
    </form>
  )
}

// -------------------------------------------------------------------- Page
export default function AccountPage() {
  usePageMeta('My account')
  const { user, signOut, loading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [ordersData, setOrdersData] = useState<{ userId: string; list: Order[] } | null>(null)
  const orders = user && ordersData?.userId === user.id ? ordersData.list : null
  const tab = searchParams.get('tab') ?? 'orders'

  useEffect(() => {
    if (!user) return
    ordersService.listByUser(user.id).then((list) => setOrdersData({ userId: user.id, list }))
  }, [user])

  if (!user) {
    return (
      <div className="container-page py-10">
        {loading ? <PageLoader label="Signing in" /> : <AuthCard />}
      </div>
    )
  }

  const tabs = [
    { id: 'orders', label: 'My orders', icon: Package },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ]

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Hi, {user.displayName.split(' ')[0]}</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/wishlist" className="btn-outline h-10 px-4 text-sm">
            <Heart className="size-4" aria-hidden /> Wishlist
          </Link>
          <button
            type="button"
            className="btn-outline h-10 px-4 text-sm text-error"
            onClick={() => signOut()}
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setSearchParams({ tab: id }, { replace: true })}
            className={cx(
              'flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium',
              tab === id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (orders === null ? <PageLoader label="Loading orders" /> : <OrdersTab orders={orders} />)}
      {tab === 'addresses' && <AddressesTab />}
      {tab === 'profile' && <ProfileTab />}
    </div>
  )
}
