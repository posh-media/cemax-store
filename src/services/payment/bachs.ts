import type {
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentProvider,
  VerifyPaymentResult,
} from '@/services/payment/types'

/**
 * Real bachs.io provider — STUB. Intentionally not connected yet.
 *
 * Going live (see docs/FIREBASE_MIGRATION.md for the backend plan):
 *
 * 1. Set VITE_BACHS_PUBLIC_KEY (and a backend secret key — NEVER VITE_*).
 * 2. initializePayment(): create the transaction server-side
 *    (POST /payments/initialize or a Cloud Function) so the secret key
 *    stays off the client. Return the hosted `redirectUrl` + `reference`
 *    stored on the order.
 * 3. verifyPayment(): call the verification endpoint server-side and
 *    reconcile amount/currency before marking the order paid.
 * 4. handleWebhook(): implement inside a Cloud Function; verify the
 *    webhook signature, match `reference`, and finalize the order exactly
 *    once (idempotent on event id).
 */
const publicKey = import.meta.env.VITE_BACHS_PUBLIC_KEY as string | undefined

export const bachsProvider: PaymentProvider = {
  id: 'bachs',
  label: 'Pay online (bachs.io)',

  isConfigured: () => Boolean(publicKey),

  async initializePayment(input: InitializePaymentInput): Promise<InitializePaymentResult> {
    void input
    // TODO: call the backend endpoint that creates a bachs transaction.
    throw new Error('bachs.io is not configured yet — set VITE_BACHS_PUBLIC_KEY and backend keys.')
  },

  async verifyPayment(reference: string): Promise<VerifyPaymentResult> {
    // TODO: call the backend endpoint that verifies a bachs transaction.
    throw new Error(`bachs.io is not configured yet — cannot verify ${reference}.`)
  },

  async handleWebhook() {
    // TODO: implement in functions/ as an HTTPS endpoint.
  },
}
