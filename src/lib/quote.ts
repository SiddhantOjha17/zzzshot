import type { CartLine } from './cart'
import { cartTotals } from './cart'
import { evaluateDiscount } from './discounts'
import type { DiscountRule } from './discounts'
import type { SiteSettings } from './site-settings'

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod'

export type PincodeRule = {
  pincode: string
  city: string | null
  state: string | null
  serviceable: boolean
  codAvailable: boolean
  minDays: number | null
  maxDays: number | null
}

export type MethodAvailability = { available: boolean; reason?: string }

export type Quote = {
  lines: CartLine[]
  /** Paise. */
  subtotal: number
  subscriptionSavings: number
  discount: number
  discountCode: string | null
  discountMessage: string | null
  shipping: number
  codFee: number
  total: number
  /** What cash on delivery would add (paise), for showing next to the option. */
  codFeeIfChosen: number
  hasSubscription: boolean
  methods: Record<PaymentMethod, MethodAvailability>
  /** Reasons the order cannot be placed right now. Empty means it can. */
  problems: string[]
}

export type QuoteInput = {
  lines: CartLine[]
  settings: SiteSettings
  /** null = no pincode entered yet. A pincode that is not in the list is passed as a rule with serviceable false. */
  pincode: PincodeRule | null
  paymentMethod: PaymentMethod | null
  discount: DiscountRule | null
  discountCodeEntered: string | null
  isFirstOrder: boolean
  onlinePaymentsEnabled: boolean
  now?: Date
}

const ONLINE: PaymentMethod[] = ['upi', 'card', 'netbanking']

/**
 * Everything a shopper pays, worked out on the server from priced lines. Prices include
 * GST, so there is no tax line. An unset shipping fee or COD fee counts as free: the
 * owners must set them before orders open.
 */
export function computeQuote(input: QuoteInput): Quote {
  const { lines, settings, pincode } = input
  const totals = cartTotals(lines)
  const subtotal = totals.subtotal ?? 0
  const subscriptionSavings = totals.savings ?? 0
  const problems: string[] = []

  let discount = 0
  let discountCode: string | null = null
  let discountMessage: string | null = null
  if (input.discountCodeEntered) {
    const result = evaluateDiscount(input.discount, {
      subtotal,
      now: input.now ?? new Date(),
      isFirstOrder: input.isFirstOrder,
    })
    if (result.ok) {
      discount = result.amount
      discountCode = input.discount!.code
    } else discountMessage = result.message
  }

  const afterDiscount = subtotal - discount
  const freeAt = settings.freeShippingThreshold
  const shipping = freeAt !== null && afterDiscount >= freeAt ? 0 : (settings.shippingFee ?? 0)

  const methods = {} as Record<PaymentMethod, MethodAvailability>
  for (const m of ONLINE) {
    methods[m] = input.onlinePaymentsEnabled
      ? { available: true }
      : { available: false, reason: 'Online payment opens soon.' }
  }
  const cod = settings.cod
  const codBase = afterDiscount + shipping + (cod.fee ?? 0)
  if (!cod.enabled) methods.cod = { available: false, reason: 'Cash on delivery is not available.' }
  else if (totals.hasSubscription)
    methods.cod = { available: false, reason: 'Subscriptions are paid online.' }
  else if (pincode && !pincode.codAvailable)
    methods.cod = { available: false, reason: 'Cash on delivery is not available at this pincode.' }
  else if (cod.maxOrderValue !== null && codBase > cod.maxOrderValue)
    methods.cod = { available: false, reason: 'This order is too large for cash on delivery.' }
  else methods.cod = { available: true }

  const codFee = input.paymentMethod === 'cod' && methods.cod.available ? (cod.fee ?? 0) : 0
  const total = afterDiscount + shipping + codFee

  if (!settings.ordersEnabled) problems.push(settings.ordersClosedMessage)
  if (lines.length === 0) problems.push('Your cart is empty.')
  if (
    lines.length > 0 &&
    settings.minimumOrderValue !== null &&
    subtotal < settings.minimumOrderValue
  ) {
    problems.push('Your order is below the minimum order value.')
  }
  if (pincode && !pincode.serviceable) problems.push(`We do not deliver to ${pincode.pincode} yet.`)
  if (input.paymentMethod && !methods[input.paymentMethod].available) {
    problems.push(methods[input.paymentMethod].reason ?? 'This payment method is not available.')
  }

  return {
    lines,
    subtotal,
    subscriptionSavings,
    discount,
    discountCode,
    discountMessage,
    shipping,
    codFee,
    total,
    codFeeIfChosen: cod.fee ?? 0,
    hasSubscription: totals.hasSubscription,
    methods,
    problems,
  }
}
