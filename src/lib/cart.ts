export const MAX_LINE_QUANTITY = 10

export type PurchaseMode = 'one-time' | 'subscription'

/**
 * Same pack bought two ways is two lines; two subscription intervals are two lines too.
 * The browser keeps only these ids and quantities. Prices always come from the server.
 */
export function lineId(
  variantId: string,
  mode: PurchaseMode,
  frequencyLabel: string | null,
): string {
  return mode === 'subscription'
    ? `${variantId}:subscription:${frequencyLabel ?? ''}`
    : `${variantId}:one-time`
}

/** What the browser remembers about a line. No names, no prices. */
export type StoredLine = {
  variantId: string
  mode: PurchaseMode
  frequencyLabel: string | null
  quantity: number
}

export type CartLine = {
  /** See `lineId`. */
  id: string
  variantId: string
  productSlug: string
  name: string
  packLabel: string
  imageSrc: string
  imageAlt: string
  quantity: number
  /** Most the shopper can add: capped at MAX_LINE_QUANTITY and by what is in stock. */
  maxQuantity: number
  mode: PurchaseMode
  /** Paise charged per unit. null until the owners set prices. */
  unitPrice: number | null
  /** One-time price per unit, used to show subscription savings. */
  compareAtUnitPrice: number | null
  /** Unit price if this line is switched to a subscription. */
  subscriptionUnitPrice: number | null
  /** False when the product has no subscription offer, so the Switch button is hidden. */
  canSubscribe: boolean
  /** "Save N%" shown on subscription lines. null shows the XX% placeholder. */
  discountPercent: number | null
  frequencyLabel: string | null
}

export type CartAction =
  | { type: 'replace'; lines: CartLine[] }
  | { type: 'add'; line: CartLine }
  | { type: 'set-quantity'; id: string; quantity: number }
  | { type: 'remove'; id: string }
  | { type: 'switch-to-subscription'; id: string; frequencyLabel: string }

const clamp = (n: number, max: number = MAX_LINE_QUANTITY) =>
  Math.min(Math.max(1, max), Math.max(1, Math.round(n)))

export const toStored = (l: CartLine): StoredLine => ({
  variantId: l.variantId,
  mode: l.mode,
  frequencyLabel: l.frequencyLabel,
  quantity: l.quantity,
})

function mergeInto(lines: CartLine[], line: CartLine): CartLine[] {
  const existing = lines.find((l) => l.id === line.id)
  if (!existing) return [...lines, { ...line, quantity: clamp(line.quantity, line.maxQuantity) }]
  return lines.map((l) =>
    l.id === line.id ? { ...l, quantity: clamp(l.quantity + line.quantity, l.maxQuantity) } : l,
  )
}

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'replace':
      return action.lines
    case 'add':
      return mergeInto(lines, action.line)
    case 'set-quantity':
      return lines.map((l) =>
        l.id === action.id ? { ...l, quantity: clamp(action.quantity, l.maxQuantity) } : l,
      )
    case 'remove':
      return lines.filter((l) => l.id !== action.id)
    case 'switch-to-subscription': {
      const target = lines.find((l) => l.id === action.id)
      if (!target || target.mode === 'subscription' || !target.canSubscribe) return lines
      const switched: CartLine = {
        ...target,
        id: lineId(target.variantId, 'subscription', action.frequencyLabel),
        mode: 'subscription',
        unitPrice: target.subscriptionUnitPrice ?? target.unitPrice,
        compareAtUnitPrice: target.unitPrice,
        frequencyLabel: action.frequencyLabel,
      }
      return mergeInto(
        lines.filter((l) => l.id !== action.id),
        switched,
      )
    }
  }
}

export type CartTotals = {
  count: number
  /** Paise, or null if any line has no price yet. */
  subtotal: number | null
  /** Paise saved by subscription lines, or null if unknown. */
  savings: number | null
  hasSubscription: boolean
}

export function cartTotals(lines: CartLine[]): CartTotals {
  let subtotal: number | null = 0
  let savings: number | null = 0
  for (const l of lines) {
    subtotal =
      subtotal === null || l.unitPrice === null ? null : subtotal + l.unitPrice * l.quantity
    if (l.mode === 'subscription') {
      savings =
        savings === null || l.unitPrice === null || l.compareAtUnitPrice === null
          ? null
          : savings + (l.compareAtUnitPrice - l.unitPrice) * l.quantity
    }
  }
  return {
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    savings,
    hasSubscription: lines.some((l) => l.mode === 'subscription'),
  }
}

/** 0 to 100. Unknown threshold or subtotal means no progress to claim. */
export function shippingProgress(subtotal: number | null, threshold: number | null): number {
  if (subtotal === null || threshold === null || threshold <= 0) return 0
  return Math.min(100, Math.round((subtotal / threshold) * 100))
}
