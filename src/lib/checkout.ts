import type { Payload } from 'payload'

import { priceCart } from './cart-pricing'
import { loadProducts } from './catalogue'
import type { DiscountRule } from './discounts'
import { paiseToRupees, rupeesToPaise } from './money'
import { generateOrderNumber } from './orders'
import { computeQuote } from './quote'
import type { PaymentMethod, PincodeRule, Quote } from './quote'
import { reserve } from './reserve'
import { toSiteSettings } from './site-settings'
import type { SiteSettings } from './site-settings'
import type { PlaceOrderInput } from './checkout-schema'
import type { StoredLine } from './cart'
import { ONLINE_PAYMENTS_ENABLED } from './payments'

/** Delivery rule for a pincode. A pincode that is not on the list is not serviceable. */
export async function loadPincodeRule(payload: Payload, pincode: string): Promise<PincodeRule> {
  const found = await payload.find({
    collection: 'pincodes',
    where: { pincode: { equals: pincode } },
    limit: 1,
    depth: 0,
  })
  const row = found.docs[0]
  return {
    pincode,
    city: row?.city ?? null,
    state: row?.state ?? null,
    serviceable: row?.serviceable === true,
    codAvailable: row?.codAvailable === true,
    minDays: row?.minDays ?? null,
    maxDays: row?.maxDays ?? null,
  }
}

export async function loadDiscountRule(
  payload: Payload,
  code: string,
): Promise<DiscountRule | null> {
  const found = await payload.find({
    collection: 'discount-codes',
    where: { code: { equals: code.trim().toUpperCase() } },
    limit: 1,
    depth: 0,
  })
  const d = found.docs[0]
  if (!d) return null
  return {
    id: d.id,
    code: d.code,
    active: d.active !== false,
    kind: d.kind === 'fixed' ? 'fixed' : 'percent',
    percentOff: d.percentOff ?? null,
    amountOff: rupeesToPaise(d.amountOff),
    minimumOrderValue: rupeesToPaise(d.minimumOrderValue),
    startsAt: d.startsAt ?? null,
    endsAt: d.endsAt ?? null,
    maxUses: d.maxUses ?? null,
    usedCount: d.usedCount ?? 0,
    firstOrderOnly: d.firstOrderOnly === true,
  }
}

export async function isFirstOrder(payload: Payload, customerId: number | null): Promise<boolean> {
  if (customerId === null) return true
  const count = await payload.count({
    collection: 'orders',
    where: { customer: { equals: customerId }, status: { not_in: ['cancelled', 'refunded'] } },
  })
  return count.totalDocs === 0
}

export type QuoteRequest = {
  lines: StoredLine[]
  pincode: string | null
  paymentMethod: PaymentMethod | null
  discountCode: string | null
  customerId: number | null
}

/** Price a cart end to end from the database. Never trusts anything but pack ids and quantities. */
export async function buildQuote(
  payload: Payload,
  request: QuoteRequest,
  deps: { settings?: SiteSettings } = {},
): Promise<{
  quote: Quote
  notices: string[]
  discountId: number | string | null
  pincode: PincodeRule | null
}> {
  const settings =
    deps.settings ?? toSiteSettings(await payload.findGlobal({ slug: 'site-settings', depth: 0 }))
  const products = await loadProducts(payload)
  const priced = priceCart(
    request.lines,
    products,
    settings.frequencies.map((f) => f.label),
  )
  const pincode = request.pincode ? await loadPincodeRule(payload, request.pincode) : null
  const discountRule = request.discountCode
    ? await loadDiscountRule(payload, request.discountCode)
    : null
  const quote = computeQuote({
    lines: priced.lines,
    settings,
    pincode,
    paymentMethod: request.paymentMethod,
    discount: discountRule,
    discountCodeEntered: request.discountCode,
    isFirstOrder: await isFirstOrder(payload, request.customerId),
    onlinePaymentsEnabled: ONLINE_PAYMENTS_ENABLED,
  })
  return {
    quote,
    notices: priced.notices,
    discountId: quote.discountCode ? (discountRule?.id ?? null) : null,
    pincode,
  }
}

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | {
      ok: false
      code: 'closed' | 'cart-changed' | 'cannot-order' | 'sold-out' | 'discount' | 'error'
      message: string
      notices?: string[]
    }

/**
 * Turn a checkout into an order. Everything is decided again here from the database: the
 * cart, prices, delivery area, discount, fees and payment method. The browser only supplies
 * who, where and which method. Stock and discount use are claimed atomically first, and
 * handed back if writing the order fails.
 */
export async function placeOrder(
  payload: Payload,
  customerId: number,
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  // A retry or double click of the same checkout returns the same order.
  const earlier = await payload.find({
    collection: 'orders',
    where: { idempotencyKey: { equals: input.idempotencyKey }, customer: { equals: customerId } },
    limit: 1,
    depth: 0,
  })
  if (earlier.docs[0]) return { ok: true, orderNumber: earlier.docs[0].orderNumber }

  const settings = toSiteSettings(await payload.findGlobal({ slug: 'site-settings', depth: 0 }))
  if (!settings.ordersEnabled)
    return { ok: false, code: 'closed', message: settings.ordersClosedMessage }

  const { quote, notices, discountId } = await buildQuote(
    payload,
    {
      lines: input.lines,
      pincode: input.address.pincode,
      paymentMethod: input.paymentMethod,
      discountCode: input.discountCode || null,
      customerId,
    },
    { settings },
  )

  if (notices.length > 0) {
    return {
      ok: false,
      code: 'cart-changed',
      message: 'Your cart changed. Please review it and try again.',
      notices,
    }
  }
  if (input.discountCode && !quote.discountCode) {
    return {
      ok: false,
      code: 'discount',
      message: quote.discountMessage ?? 'This code is not valid.',
    }
  }
  if (quote.problems.length > 0)
    return { ok: false, code: 'cannot-order', message: quote.problems[0]! }
  if (input.paymentMethod !== 'cod') {
    // Online payments are connected in the payments step; until then COD is the only way to complete.
    return { ok: false, code: 'cannot-order', message: 'Online payment opens soon.' }
  }

  const claimed = await reserve(
    payload,
    quote.lines.map((l) => ({ variantId: Number(l.variantId), quantity: l.quantity })),
    discountId === null ? null : Number(discountId),
  )
  if (!claimed.ok) {
    if (claimed.reason === 'discount-used')
      return { ok: false, code: 'discount', message: 'This code has just been fully used.' }
    const line = quote.lines.find((l) => Number(l.variantId) === claimed.variantId)
    return {
      ok: false,
      code: 'sold-out',
      message: `${line ? `${line.name}, ${line.packLabel}` : 'An item'} has just sold out.`,
    }
  }

  const customer = await payload.findByID({ collection: 'customers', id: customerId, depth: 0 })
  const a = input.address
  const base = {
    status: 'confirmed' as const, // cash on delivery needs no payment before it is confirmed
    customer: customerId,
    contactPhone: customer.phone,
    contactEmail: input.contactEmail || undefined,
    items: quote.lines.map((l) => ({
      variant: Number(l.variantId),
      productName: l.name,
      packLabel: l.packLabel,
      quantity: l.quantity,
      unitPrice: paiseToRupees(l.unitPrice) ?? 0,
      purchaseMode: l.mode,
      frequencyLabel: l.frequencyLabel ?? undefined,
    })),
    totals: {
      subtotal: paiseToRupees(quote.subtotal)!,
      subscriptionSavings: paiseToRupees(quote.subscriptionSavings)!,
      discount: paiseToRupees(quote.discount)!,
      shipping: paiseToRupees(quote.shipping)!,
      codFee: paiseToRupees(quote.codFee)!,
      total: paiseToRupees(quote.total)!,
    },
    discountCode: quote.discountCode ?? undefined,
    payment: { method: input.paymentMethod, status: 'unpaid' as const },
    shippingAddress: {
      fullName: a.fullName,
      line1: a.line1,
      line2: a.line2,
      landmark: a.landmark || undefined,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
    },
    gst: input.gst ? { gstin: input.gst.gstin, businessName: input.gst.businessName } : undefined,
    idempotencyKey: input.idempotencyKey,
  }

  let orderNumber: string | null = null
  try {
    // The number is short and random; on the rare clash, draw another.
    for (let attempt = 0; attempt < 5 && !orderNumber; attempt++) {
      const candidate = generateOrderNumber()
      try {
        const order = await payload.create({
          collection: 'orders',
          data: { ...base, orderNumber: candidate } as never,
        })
        orderNumber = order.orderNumber
      } catch (error) {
        const paths =
          (error as { data?: { errors?: { path?: string }[] } }).data?.errors?.map((e) => e.path) ??
          []
        if (paths.includes('orderNumber')) continue
        if (paths.includes('idempotencyKey')) {
          // A parallel request with the same key won. Give the stock back and return its order.
          await claimed.reservation.release()
          const won = await payload.find({
            collection: 'orders',
            where: { idempotencyKey: { equals: input.idempotencyKey } },
            limit: 1,
            depth: 0,
          })
          if (won.docs[0]) return { ok: true, orderNumber: won.docs[0].orderNumber }
        }
        throw error
      }
    }
    if (!orderNumber) throw new Error('Could not allocate an order number')
  } catch (error) {
    console.error('placeOrder failed after reserving stock; releasing it', error)
    await claimed.reservation.release()
    return {
      ok: false,
      code: 'error',
      message:
        'Something went wrong placing your order. You have not been charged. Please try again.',
    }
  }

  await saveCustomerDetails(payload, customerId, input)
  return { ok: true, orderNumber }
}

/** Remember the name, email and (if asked) the address for next time. Never blocks the order. */
async function saveCustomerDetails(payload: Payload, customerId: number, input: PlaceOrderInput) {
  try {
    const email = input.contactEmail || undefined
    await payload.update({
      collection: 'customers',
      id: customerId,
      data: { name: input.address.fullName, ...(email ? { contactEmail: email } : {}) },
    })
    if (!input.saveAddress) return
    const a = input.address
    const same = await payload.find({
      collection: 'addresses',
      where: {
        customer: { equals: customerId },
        pincode: { equals: a.pincode },
        line1: { equals: a.line1 },
        line2: { equals: a.line2 },
      },
      limit: 1,
      depth: 0,
    })
    if (same.docs[0]) return
    const existing = await payload.count({
      collection: 'addresses',
      where: { customer: { equals: customerId } },
    })
    await payload.create({
      collection: 'addresses',
      data: {
        customer: customerId,
        fullName: a.fullName,
        line1: a.line1,
        line2: a.line2,
        landmark: a.landmark || undefined,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        type: a.type,
        isDefault: existing.totalDocs === 0,
        gstin: input.gst?.gstin,
        businessName: input.gst?.businessName,
      },
    })
  } catch (error) {
    console.error('Could not save customer details', error)
  }
}
