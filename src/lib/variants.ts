import type { Product, VariantSelection } from '@/types'

/**
 * Effective selling price: while a flash-sale window is live the flash price
 * wins, otherwise the base price. Variant deltas are added on top.
 */
export function isFlashSaleLive(product: Product, now = Date.now()): boolean {
  if (!product.flashSale || product.flashSalePrice == null) return false
  if (!product.flashSaleEndsAt) return true
  const end = Date.parse(product.flashSaleEndsAt)
  return Number.isNaN(end) || now <= end
}

export function basePrice(product: Product, now = Date.now()): number {
  return isFlashSaleLive(product, now) ? (product.flashSalePrice ?? product.price) : product.price
}

/**
 * Price displayed as "was" — only meaningful when it exceeds the selling
 * price (regular discount), never during a flash sale where `originalPrice`
 * stays the strikethrough anyway.
 */
export function wasPrice(product: Product, now = Date.now()): number | undefined {
  const selling = basePrice(product, now)
  const anchor = isFlashSaleLive(product, now)
    ? Math.max(product.originalPrice ?? 0, product.price)
    : product.originalPrice
  return anchor && anchor > selling ? anchor : undefined
}

/** Build the variant key the cart stores, e.g. "Storage=256GB|Colour=Black". */
export function buildVariantKey(product: Product, selected: Record<string, string>): string {
  return (product.variantGroups ?? [])
    .map((group) => `${group.name}=${selected[group.name] ?? group.options[0]?.label ?? ''}`)
    .join('|')
}

export function parseVariantKey(key: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const part of key.split('|')) {
    const [name, value] = part.split('=')
    if (name && value) out[name] = value
  }
  return out
}

/** Resolve a selection map to a concrete priced VariantSelection. */
export function resolveVariant(
  product: Product,
  selected: Record<string, string>,
  now = Date.now(),
): VariantSelection | undefined {
  const groups = product.variantGroups ?? []
  if (groups.length === 0) return undefined
  let delta = 0
  const labels: string[] = []
  for (const group of groups) {
    const chosen = selected[group.name] ?? group.options[0]?.label
    const option = group.options.find((opt) => opt.label === chosen)
    if (!option) return undefined
    delta += option.priceDelta ?? 0
    labels.push(option.label)
  }
  return {
    key: buildVariantKey(product, selected),
    label: labels.join(' · '),
    unitPrice: basePrice(product, now) + delta,
  }
}

/** The default selection — first option of every group. */
export function defaultVariant(product: Product, now = Date.now()): VariantSelection | undefined {
  const groups = product.variantGroups ?? []
  if (groups.length === 0) return undefined
  const selected = Object.fromEntries(groups.map((group) => [group.name, group.options[0]!.label]))
  return resolveVariant(product, selected, now)
}

/** Resolve a stored variantKey back to a priced selection. */
export function variantFromKey(
  product: Product,
  key: string | undefined,
  now = Date.now(),
): VariantSelection | undefined {
  if (!key) return defaultVariant(product, now)
  return resolveVariant(product, parseVariantKey(key), now) ?? defaultVariant(product, now)
}

/** Unit price for a cart line — variant price or base price. */
export function unitPriceFor(product: Product, variantKey?: string, now = Date.now()): number {
  if (variantKey) {
    return variantFromKey(product, variantKey, now)?.unitPrice ?? basePrice(product, now)
  }
  return basePrice(product, now)
}
