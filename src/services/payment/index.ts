import { bachsProvider } from '@/services/payment/bachs'
import { mockBachsProvider } from '@/services/payment/mock-bachs'
import type { PaymentProvider } from '@/services/payment/types'

export type { PaymentProvider } from '@/services/payment/types'

/**
 * Active provider resolution. Until VITE_BACHS_PUBLIC_KEY is set the mock
 * gateway runs, so the whole checkout flow works end-to-end today.
 */
export function getPaymentProvider(): PaymentProvider {
  return bachsProvider.isConfigured() ? bachsProvider : mockBachsProvider
}
