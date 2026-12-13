import { Lock } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Spinner } from '@/components/ui/States'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/context/auth-context'
import { authService } from '@/services/auth.service'
import { useToast } from '@/context/toast-context'
import { usePageMeta } from '@/hooks/usePageMeta'

export default function AdminLoginPage() {
  usePageMeta('Admin sign in')
  const { signIn, signOut, loading, isAdmin } = useAuth()
  const notify = useToast()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: string } }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (isAdmin) {
    return <Navigate to={location.state?.from ?? '/admin'} replace />
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo dark to="/" />
        </div>
        <form
          className="card p-6"
          onSubmit={async (event) => {
            event.preventDefault()
            setError(null)
            try {
              await signIn(email, password)
              const current = authService.currentUser()
              if (current?.role !== 'admin') {
                await signOut()
                setError('This account is not an admin. Staff accounts only.')
                return
              }
              notify({ message: 'Welcome back, admin.', tone: 'success' })
              navigate(location.state?.from ?? '/admin', { replace: true })
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Sign-in failed.')
            }
          }}
        >
          <h1 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <Lock className="size-5 text-brand" aria-hidden /> Admin sign in
          </h1>
          <p className="mt-1 text-sm text-muted">Staff only — customers use the storefront.</p>
          <div className="mt-5 space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Email</span>
              <input
                type="email"
                className="field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Password</span>
              <input
                type="password"
                className="field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>
          </div>
          {error && (
            <p className="mt-3 text-sm text-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary mt-4 w-full" disabled={loading}>
            {loading ? <Spinner /> : 'Sign in'}
          </button>
          <p className="mt-3 text-center text-xs text-muted">
            Demo admin: admin@cemax.store / CemaxAdmin123!
          </p>
          <p className="mt-4 text-center">
            <Link to="/" className="text-sm font-medium text-brand hover:underline">
              ← Back to store
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
