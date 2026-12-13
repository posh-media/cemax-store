import { Home, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'

export default function NotFoundPage() {
  usePageMeta('Page not found')
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-7xl font-extrabold text-brand">404</p>
      <h1 className="mt-2 text-xl font-bold text-ink">This page doesn't exist</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        The link may be broken or the page may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary h-10 px-4 text-sm">
          <Home className="size-4" aria-hidden /> Go home
        </Link>
        <Link to="/shop" className="btn-outline h-10 px-4 text-sm">
          <Search className="size-4" aria-hidden /> Browse products
        </Link>
      </div>
    </div>
  )
}
