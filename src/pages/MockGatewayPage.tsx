import { CheckCircle2, CreditCard, Landmark, Loader2, ShieldCheck, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { usePageMeta } from '@/hooks/usePageMeta'
import { formatNaira } from '@/lib/format'
import { fromKobo } from '@/lib/money'
import { getMockSession, recordMockOutcome } from '@/services/payment/mock-bachs'

/**
 * Simulated bachs.io hosted checkout. The real flow redirects the shopper to
 * bachs' hosted page; here we let you choose the outcome to test every path.
 */
export default function MockGatewayPage() {
  usePageMeta('Secure payment')
  const { reference = '' } = useParams()
  const [searchParams] = useSearchParams()
  const [busy, setBusy] = useState<'success' | 'failed' | null>(null)

  const session = getMockSession(reference)
  const returnUrl = searchParams.get('return') || `${window.location.origin}/payment/callback`

  const finish = (outcome: 'success' | 'failed' | 'cancelled') => {
    recordMockOutcome(reference, outcome)
    const target = `${returnUrl}?reference=${encodeURIComponent(reference)}`
    window.location.assign(target)
  }

  if (!session) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Payment session not found</h1>
        <p className="mt-2 text-sm text-muted">This payment link has expired or already been used.</p>
        <Link to="/shop" className="btn-primary mt-5 inline-flex h-10 px-4 text-sm">
          Back to shop
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0f172a] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-pop">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-ink">bachs<span className="text-brand">.io</span> checkout</span>
          <span className="chip bg-ink/5 text-muted">TEST MODE</span>
        </div>

        <div className="mt-5 rounded-card border border-line bg-canvas p-4 text-center">
          <p className="text-xs text-muted">Paying Cemax for order {session.orderNumber}</p>
          <p className="mt-1 text-3xl font-extrabold text-ink">
            {formatNaira(fromKobo(session.amountKobo))}
          </p>
          <p className="mt-1 text-xs text-muted">{session.customerEmail}</p>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setBusy('success')
              window.setTimeout(() => finish('success'), 900)
            }}
            className="btn-primary h-12 w-full"
          >
            {busy === 'success' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CreditCard className="size-4" aria-hidden />}
            {busy === 'success' ? 'Processing…' : 'Pay with card'}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setBusy('success')
              window.setTimeout(() => finish('success'), 1200)
            }}
            className="btn-outline h-12 w-full"
          >
            {busy === 'success' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Landmark className="size-4" aria-hidden />}
            Pay with bank transfer
          </button>
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
          <ShieldCheck className="size-4 text-success" aria-hidden /> Secured by bachs.io · 256-bit encryption
        </p>

        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-center text-xs font-medium text-muted">Simulate other outcomes:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setBusy('failed')
                window.setTimeout(() => finish('failed'), 800)
              }}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-control border border-error/30 text-xs font-semibold text-error hover:bg-error/5"
            >
              <XCircle className="size-4" aria-hidden /> Simulate failure
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => finish('cancelled')}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-control border border-line text-xs font-semibold text-muted hover:bg-canvas"
            >
              Cancel payment
            </button>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <Link to="/" className="text-white/60 hover:text-white" aria-label="Cemax home">
          <span className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="size-4" aria-hidden /> Return to Cemax
          </span>
        </Link>
      </div>
      <p className="mt-4 text-xs text-white/40">Mock gateway for development — no real money moves.</p>
    </div>
  )
}
