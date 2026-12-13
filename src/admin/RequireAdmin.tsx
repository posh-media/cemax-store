import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/auth-context'
import { PageLoader } from '@/components/ui/States'

/** Gate: only signed-in admins reach /admin pages. */
export function RequireAdmin() {
  const { isAdmin, loading } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader label="Checking access" />
  if (!isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
