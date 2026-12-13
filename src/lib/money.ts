/** Money helpers. The store keeps whole Naira; gateways charge kobo. */

/** Convert Naira major units to kobo. */
export function toKobo(amountNaira: number): number {
  return Math.round(amountNaira * 100)
}

export function fromKobo(amountKobo: number): number {
  return amountKobo / 100
}
