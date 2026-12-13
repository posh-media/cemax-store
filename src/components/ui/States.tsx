import { Loader2, PackageSearch, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted">
      <Loader2 className="size-8 animate-spin text-brand" aria-hidden />
      <p className="text-sm">{label}…</p>
    </div>
  )
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden />
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string
  body?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-white px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-canvas text-muted">
        {icon ?? <PackageSearch className="size-7" aria-hidden />}
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {body && <p className="max-w-md text-sm text-muted">{body}</p>}
      {action}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  body,
  onRetry,
}: {
  title?: string
  body?: string | null
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-error/20 bg-error/[0.03] px-6 py-14 text-center">
      <TriangleAlert className="size-8 text-error" aria-hidden />
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {body && <p className="max-w-md text-sm text-muted">{body}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline mt-1 h-10 px-4 text-sm">
          Try again
        </button>
      )}
    </div>
  )
}
