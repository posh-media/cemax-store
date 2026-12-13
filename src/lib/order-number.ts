import { ORDER_NUMBER_PREFIX } from '@/lib/constants'

/**
 * Generate a customer-facing order number like `CEX-261213-K7QX9`.
 * Collision-safe enough for a single store; the mock db also dedupes ids.
 */
export function generateOrderNumber(now = new Date()): string {
  const date = now.toISOString().slice(2, 10).replace(/-/g, '')
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(5)
  const cryptoSource = globalThis.crypto
  if (cryptoSource?.getRandomValues) {
    cryptoSource.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  const random = Array.from(bytes, (byte) => alphabet[byte % alphabet.length])
  return `${ORDER_NUMBER_PREFIX}-${date}-${random.join('')}`
}

export function generateId(prefix: string): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = new Uint8Array(10)
  globalThis.crypto?.getRandomValues?.(bytes)
  const random = Array.from(bytes, (byte) => alphabet[byte % alphabet.length])
  return `${prefix}_${random.join('')}`
}
