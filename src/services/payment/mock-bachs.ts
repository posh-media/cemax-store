import { appStore } from '@/lib/storage'
import { toKobo } from '@/lib/money'
import type {
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentOutcome,
  PaymentProvider,
  VerifyPaymentResult,
} from '@/services/payment/types'

/**
 * MockBachsProvider — simulates the full bachs.io redirect flow locally:
 *
 *   initializePayment()  → creates a pending session and returns a
 *                          redirect to /pay/mock/:reference
 *   Mock gateway page    → shopper picks success / failure / cancel
 *   verifyPayment()      → callback page reads the recorded outcome
 *
 * Swap for BachsProvider (bachs.ts) to go live — same interface.
 */

interface MockSession {
  reference: string
  orderId: string
  orderNumber: string
  amountKobo: number
  customerEmail: string
  customerName: string
  createdAt: string
  outcome: PaymentOutcome | null
}

const key = (reference: string) => `pay:${reference}`

function makeReference(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  return `BACHS-MOCK-${Date.now().toString(36).toUpperCase()}-${Array.from(
    bytes,
    (b) => alphabet[b % alphabet.length],
  ).join('')}`
}

export const mockBachsProvider: PaymentProvider = {
  id: 'bachs',
  label: 'Pay online (bachs.io)',

  isConfigured: () => true,

  initializePayment(input: InitializePaymentInput): Promise<InitializePaymentResult> {
    const reference = makeReference()
    const session: MockSession = {
      reference,
      orderId: input.order.id,
      orderNumber: input.order.orderNumber,
      amountKobo: toKobo(input.order.total),
      customerEmail: input.customer.email,
      customerName: input.customer.name,
      createdAt: new Date().toISOString(),
      outcome: null,
    }
    appStore.set(key(reference), session)
    return Promise.resolve({
      reference,
      redirectUrl: `/pay/mock/${encodeURIComponent(reference)}?return=${encodeURIComponent(input.returnUrl)}`,
    })
  },

  verifyPayment(reference: string): Promise<VerifyPaymentResult> {
    const session = appStore.get<MockSession | null>(key(reference), null)
    if (!session) {
      return Promise.resolve({ reference, status: 'failed' })
    }
    return Promise.resolve({
      reference: session.reference,
      status: session.outcome ?? 'pending',
      amountKobo: session.amountKobo,
      orderId: session.orderId,
    })
  },

  /** Real providers verify a signature server-side — see bachs.ts. */
  async handleWebhook() {
    // No-op in mock mode.
  },
}

/** Used by the simulated gateway page to record the shopper's choice. */
export function recordMockOutcome(reference: string, outcome: Exclude<PaymentOutcome, 'pending'>) {
  const session = appStore.get<MockSession | null>(key(reference), null)
  if (!session) return null
  session.outcome = outcome
  appStore.set(key(reference), session)
  return session
}

export function getMockSession(reference: string): MockSession | null {
  return appStore.get<MockSession | null>(key(reference), null)
}
