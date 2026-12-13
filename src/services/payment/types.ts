import type { Order } from '@/types'

/**
 * Payment provider contract — bachs.io plugs in behind this interface.
 * Checkout code only ever talks to `PaymentProvider`, never a gateway SDK.
 */

export interface PaymentCustomer {
  name: string
  email: string
  phone: string
}

export interface InitializePaymentInput {
  order: Order
  customer: PaymentCustomer
  /** Where the gateway should send the shopper after the attempt. */
  returnUrl: string
}

export interface InitializePaymentResult {
  /** Gateway transaction reference. */
  reference: string
  /** Redirect the shopper here to complete payment. */
  redirectUrl: string
}

export type PaymentOutcome = 'success' | 'failed' | 'cancelled' | 'pending'

export interface VerifyPaymentResult {
  reference: string
  status: PaymentOutcome
  /** Amount the gateway confirms was paid, in kobo. */
  amountKobo?: number
  orderId?: string
}

export interface PaymentProvider {
  /** Stable id stored on orders as `paymentGateway`. */
  readonly id: 'bachs'
  readonly label: string
  /** False when env keys are missing — checkout hides the method. */
  isConfigured(): boolean
  initializePayment(input: InitializePaymentInput): Promise<InitializePaymentResult>
  verifyPayment(reference: string): Promise<VerifyPaymentResult>
  /**
   * Server-side webhook entry point. Client-side SPAs can't receive
   * webhooks — this is a placeholder documenting where the real handler
   * will live (a Cloud Function / backend endpoint).
   */
  handleWebhook?(payload: unknown, signature?: string): Promise<void>
}
