import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageLoader } from '@/components/ui/States'
import { useCart } from '@/context/cart-context'
import { usePageMeta } from '@/hooks/usePageMeta'
import { ordersService } from '@/services/orders.service'
import { getPaymentProvider } from '@/services/payment'

/**
 * Return URL after the payment gateway. Verifies the reference, applies the
 * outcome to the order (paid/failed/cancelled), clears the cart on success,
 * then routes to confirmation or back to checkout.
 */
export default function PaymentCallbackPage() {
  usePageMeta('Verifying payment')
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { clear } = useCart()
  const ran = useRef(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const reference = searchParams.get('reference')
    ;(async () => {
      if (!reference) {
        setError('Missing payment reference.')
        return
      }
      const provider = getPaymentProvider()
      const result = await provider.verifyPayment(reference)
      const orderId = result.orderId
      if (!orderId) {
        setError('Could not match this payment to an order.')
        return
      }
      const status = result.status === 'pending' ? 'failed' : result.status
      const order = await ordersService.applyPaymentOutcome(orderId, status, reference)
      if (!order) {
        setError('Could not match this payment to an order.')
        return
      }
      if (status === 'success') {
        clear()
        window.localStorage.removeItem('cemax:coupon')
        navigate(`/order-confirmation/${order.orderNumber}`, { replace: true })
      } else {
        navigate(`/checkout?payment=${status === 'cancelled' ? 'cancelled' : 'failed'}`, {
          replace: true,
        })
      }
    })().catch(() => setError('Could not verify your payment. Check your orders or contact support.'))
  }, [searchParams, navigate, clear])

  if (error) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Payment verification problem</h1>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Link to="/account?tab=orders" className="btn-primary mt-5 inline-flex h-10 px-4 text-sm">
          View my orders
        </Link>
      </div>
    )
  }
  return <PageLoader label="Verifying your payment" />
}
