import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ToastContext, type ToastOptions } from '@/context/toast-context'

interface ActiveToast extends ToastOptions {
  id: number
}

const TOAST_DURATION_MS = 3500

const toneIcon = {
  success: <CircleCheck className="size-5 shrink-0 text-success" aria-hidden />,
  info: <Info className="size-5 shrink-0 text-accent" aria-hidden />,
  error: <CircleAlert className="size-5 shrink-0 text-error" aria-hidden />,
  warning: <TriangleAlert className="size-5 shrink-0 text-[#b07600]" aria-hidden />,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ActiveToast[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback(
    (id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)),
    [],
  )

  const notify = useCallback(
    (toast: ToastOptions) => {
      const id = nextId.current++
      setToasts((current) => [...current.slice(-2), { ...toast, id }])
      window.setTimeout(() => dismiss(id), TOAST_DURATION_MS)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:left-auto sm:right-6 sm:items-end"
        role="status"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-sm animate-fade-in items-center gap-3 rounded-card border border-line bg-white py-3 pl-4 pr-2 text-sm text-ink shadow-pop"
          >
            {toneIcon[toast.tone ?? 'success']}
            <p className="min-w-0 flex-1">{toast.message}</p>
            {toast.action && (
              <Link
                to={toast.action.to}
                onClick={() => dismiss(toast.id)}
                className="shrink-0 rounded-md px-2 py-1 font-semibold text-brand hover:bg-tint"
              >
                {toast.action.label}
              </Link>
            )}
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="grid size-8 shrink-0 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
