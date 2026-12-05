export type DiscountRule = {
  id: number | string
  code: string
  active: boolean
  kind: 'percent' | 'fixed'
  percentOff: number | null
  /** Paise. */
  amountOff: number | null
  /** Paise. */
  minimumOrderValue: number | null
  startsAt: string | null
  endsAt: string | null
  maxUses: number | null
  usedCount: number
  firstOrderOnly: boolean
}

export type DiscountResult = { ok: true; amount: number } | { ok: false; message: string }

/**
 * Whether a code applies to this order and how much it takes off (paise). The same
 * message is shown for codes that do not exist and codes that are switched off, so
 * people cannot probe for codes that are valid but disabled.
 */
export function evaluateDiscount(
  rule: DiscountRule | null,
  ctx: { subtotal: number; now: Date; isFirstOrder: boolean },
): DiscountResult {
  const invalid = { ok: false, message: 'This code is not valid.' } as const
  if (!rule || !rule.active) return invalid
  if (rule.startsAt && new Date(rule.startsAt).getTime() > ctx.now.getTime())
    return { ok: false, message: 'This code is not active yet.' }
  if (rule.endsAt && new Date(rule.endsAt).getTime() <= ctx.now.getTime())
    return { ok: false, message: 'This code has expired.' }
  if (rule.maxUses !== null && rule.usedCount >= rule.maxUses)
    return { ok: false, message: 'This code has been fully used.' }
  if (rule.firstOrderOnly && !ctx.isFirstOrder)
    return { ok: false, message: 'This code is for first orders only.' }
  if (rule.minimumOrderValue !== null && ctx.subtotal < rule.minimumOrderValue) {
    return { ok: false, message: 'Your order is below the minimum for this code.' }
  }
  const raw =
    rule.kind === 'percent'
      ? Math.round((ctx.subtotal * (rule.percentOff ?? 0)) / 100)
      : (rule.amountOff ?? 0)
  // A code can never take off more than the order is worth.
  const amount = Math.max(0, Math.min(raw, ctx.subtotal))
  if (amount === 0) return invalid
  return { ok: true, amount }
}
