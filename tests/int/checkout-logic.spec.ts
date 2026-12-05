import { describe, expect, it } from 'vitest'

import type { CartLine } from '@/lib/cart'
import { evaluateDiscount } from '@/lib/discounts'
import type { DiscountRule } from '@/lib/discounts'
import { formatPhone, normalizePhone } from '@/lib/phone'
import { computeQuote } from '@/lib/quote'
import type { PincodeRule, QuoteInput } from '@/lib/quote'
import { SESSION_TTL_SECONDS, signSession, verifySession } from '@/lib/session'
import type { SiteSettings } from '@/lib/site-settings'

describe('normalizePhone', () => {
  it('accepts the ways people type an Indian mobile number', () => {
    for (const input of [
      '9876543210',
      '+919876543210',
      '+91 98765 43210',
      '98765-43210',
      '09876543210',
      '919876543210',
      '0091 9876543210',
      ' (98765) 43210 ',
    ]) {
      expect(normalizePhone(input)).toBe('9876543210')
    }
  })
  it('rejects things that cannot be a mobile number', () => {
    for (const input of [
      '',
      null,
      undefined,
      '12345',
      '1234567890',
      '5876543210',
      '98765432101',
      'abcdefghij',
      '+44 7911 123456',
    ]) {
      expect(normalizePhone(input)).toBeNull()
    }
  })
  it('formats for display', () => expect(formatPhone('9876543210')).toBe('98765 43210'))
})

describe('sessions', () => {
  const secret = 'a-secret-that-is-long-enough-for-tests'
  const now = Date.UTC(2026, 11, 5)

  it('verifies a token it signed and gives back the customer id', () => {
    expect(verifySession(signSession(42, secret, now), secret, now + 1000)).toBe('42')
  })
  it('rejects a token signed with another secret, or altered', () => {
    const token = signSession(42, secret, now)
    expect(verifySession(token, 'a-different-secret-entirely-xxxxxxxx', now)).toBeNull()
    const [id, exp, sig] = token.split('.')
    expect(verifySession(`43.${exp}.${sig}`, secret, now)).toBeNull() // someone else's id
    expect(verifySession(`${id}.${Number(exp) + 99999}.${sig}`, secret, now)).toBeNull() // longer expiry
    expect(verifySession(`${id}.${exp}.${sig}x`, secret, now)).toBeNull()
  })
  it('expires after 30 days', () => {
    const token = signSession(7, secret, now)
    expect(verifySession(token, secret, now + (SESSION_TTL_SECONDS - 5) * 1000)).toBe('7')
    expect(verifySession(token, secret, now + (SESSION_TTL_SECONDS + 5) * 1000)).toBeNull()
  })
  it('rejects junk without throwing', () => {
    for (const t of [undefined, null, '', 'abc', 'a.b', 'a.b.c', '1.2', '1.2.3.4', '-1.5.x', '1..'])
      expect(verifySession(t, secret, now)).toBeNull()
  })
})

const rule = (over: Partial<DiscountRule> = {}): DiscountRule => ({
  id: 1,
  code: 'WELCOME10',
  active: true,
  kind: 'percent',
  percentOff: 10,
  amountOff: null,
  minimumOrderValue: null,
  startsAt: null,
  endsAt: null,
  maxUses: null,
  usedCount: 0,
  firstOrderOnly: false,
  ...over,
})
const ctx = { subtotal: 100000, now: new Date('2026-12-05T10:00:00Z'), isFirstOrder: true }

describe('evaluateDiscount', () => {
  it('takes a percentage off, rounded to the paisa', () => {
    expect(evaluateDiscount(rule(), ctx)).toEqual({ ok: true, amount: 10000 })
    expect(evaluateDiscount(rule({ percentOff: 15 }), { ...ctx, subtotal: 19999 })).toEqual({
      ok: true,
      amount: 3000,
    })
  })
  it('takes a fixed amount off but never more than the order', () => {
    expect(evaluateDiscount(rule({ kind: 'fixed', amountOff: 5000 }), ctx)).toEqual({
      ok: true,
      amount: 5000,
    })
    expect(evaluateDiscount(rule({ kind: 'fixed', amountOff: 999999 }), ctx)).toEqual({
      ok: true,
      amount: 100000,
    })
  })
  it('says the same thing for a missing code and a switched-off one', () => {
    const a = evaluateDiscount(null, ctx)
    const b = evaluateDiscount(rule({ active: false }), ctx)
    expect(a).toEqual(b)
    expect(a).toEqual({ ok: false, message: 'This code is not valid.' })
  })
  it('respects the start and end dates', () => {
    expect(evaluateDiscount(rule({ startsAt: '2026-12-06T00:00:00Z' }), ctx)).toMatchObject({
      ok: false,
      message: 'This code is not active yet.',
    })
    expect(evaluateDiscount(rule({ endsAt: '2026-12-05T09:00:00Z' }), ctx)).toMatchObject({
      ok: false,
      message: 'This code has expired.',
    })
    expect(
      evaluateDiscount(
        rule({ startsAt: '2026-12-01T00:00:00Z', endsAt: '2026-12-31T00:00:00Z' }),
        ctx,
      ).ok,
    ).toBe(true)
  })
  it('stops at the maximum number of uses', () => {
    expect(evaluateDiscount(rule({ maxUses: 5, usedCount: 4 }), ctx).ok).toBe(true)
    expect(evaluateDiscount(rule({ maxUses: 5, usedCount: 5 }), ctx)).toMatchObject({
      ok: false,
      message: 'This code has been fully used.',
    })
  })
  it('keeps first-order codes for first orders', () => {
    expect(
      evaluateDiscount(rule({ firstOrderOnly: true }), { ...ctx, isFirstOrder: false }),
    ).toMatchObject({ ok: false })
    expect(evaluateDiscount(rule({ firstOrderOnly: true }), ctx).ok).toBe(true)
  })
  it('enforces the minimum order value', () => {
    expect(evaluateDiscount(rule({ minimumOrderValue: 150000 }), ctx)).toMatchObject({ ok: false })
    expect(evaluateDiscount(rule({ minimumOrderValue: 100000 }), ctx).ok).toBe(true)
  })
  it('does not apply a code that would take off nothing', () => {
    expect(evaluateDiscount(rule({ percentOff: null }), ctx).ok).toBe(false)
  })
})

const settings = (over: Partial<SiteSettings> = {}): SiteSettings => ({
  ordersEnabled: true,
  ordersClosedMessage: 'Orders open soon.',
  announcement: null,
  freeShippingThreshold: 99900,
  shippingFee: 6000,
  minimumOrderValue: null,
  cod: { enabled: true, fee: 4000, maxOrderValue: null },
  frequencies: [{ label: '2 weeks', intervalDays: 14 }],
  deliveryEstimate: '',
  taxNote: '',
  fssaiLicenceNumber: null,
  ...over,
})

const line = (over: Partial<CartLine> = {}): CartLine => ({
  id: '3:one-time',
  variantId: '3',
  productSlug: 'cold-brew',
  name: 'Cold Brew',
  packLabel: 'Pack of 3',
  imageSrc: '/x.jpg',
  imageAlt: '',
  quantity: 1,
  maxQuantity: 10,
  mode: 'one-time',
  unitPrice: 54900,
  compareAtUnitPrice: 54900,
  subscriptionUnitPrice: 49410,
  canSubscribe: true,
  discountPercent: 10,
  frequencyLabel: null,
  ...over,
})

const pin = (over: Partial<PincodeRule> = {}): PincodeRule => ({
  pincode: '400001',
  city: 'Mumbai',
  state: 'Maharashtra',
  serviceable: true,
  codAvailable: true,
  minDays: 1,
  maxDays: 3,
  ...over,
})

const quote = (over: Partial<QuoteInput> = {}) =>
  computeQuote({
    lines: [line()],
    settings: settings(),
    pincode: pin(),
    paymentMethod: 'cod',
    discount: null,
    discountCodeEntered: null,
    isFirstOrder: true,
    onlinePaymentsEnabled: false,
    now: new Date('2026-12-05T10:00:00Z'),
    ...over,
  })

describe('computeQuote: totals', () => {
  it('adds shipping below the free-shipping threshold, and COD fee for COD', () => {
    const q = quote()
    expect(q).toMatchObject({
      subtotal: 54900,
      shipping: 6000,
      codFee: 4000,
      total: 64900,
      problems: [],
    })
  })
  it('makes shipping free at or above the threshold', () => {
    expect(quote({ lines: [line({ quantity: 2 })] })).toMatchObject({
      subtotal: 109800,
      shipping: 0,
      total: 113800,
    })
    expect(quote({ lines: [line({ unitPrice: 99900 })] }).shipping).toBe(0) // exactly at the threshold
  })
  it('judges free shipping after the discount, not before', () => {
    const base = { lines: [line({ unitPrice: 100000 })] }
    // ₹1,000 is over the ₹999 threshold, so shipping is free...
    expect(quote(base).shipping).toBe(0)
    // ...but with 10% off it is ₹900, below the threshold, so shipping is charged.
    const discounted = quote({
      ...base,
      discount: rule({ percentOff: 10 }),
      discountCodeEntered: 'WELCOME10',
    })
    expect(discounted).toMatchObject({ discount: 10000, shipping: 6000 })
  })
  it('charges no COD fee for online payment', () => {
    expect(quote({ paymentMethod: 'upi', onlinePaymentsEnabled: true })).toMatchObject({
      codFee: 0,
      total: 60900,
    })
  })
  it('treats an unset shipping fee and COD fee as free', () => {
    const q = quote({
      settings: settings({
        shippingFee: null,
        cod: { enabled: true, fee: null, maxOrderValue: null },
      }),
    })
    expect(q).toMatchObject({ shipping: 0, codFee: 0, total: 54900 })
  })
  it('applies a valid discount to the total and reports an invalid one', () => {
    const ok = quote({ discount: rule(), discountCodeEntered: 'welcome10' })
    expect(ok).toMatchObject({
      discount: 5490,
      discountCode: 'WELCOME10',
      discountMessage: null,
      total: 59410,
    })
    const bad = quote({ discount: null, discountCodeEntered: 'NOPE' })
    expect(bad).toMatchObject({
      discount: 0,
      discountCode: null,
      discountMessage: 'This code is not valid.',
    })
  })
  it('reports subscription savings', () => {
    const q = quote({
      lines: [
        line({ mode: 'subscription', unitPrice: 49410, compareAtUnitPrice: 54900, quantity: 2 }),
      ],
      paymentMethod: null,
    })
    expect(q.subscriptionSavings).toBe(10980)
    expect(q.hasSubscription).toBe(true)
  })
})

describe('computeQuote: payment methods', () => {
  it('keeps online methods unavailable until online payments are connected', () => {
    expect(quote().methods.upi).toEqual({ available: false, reason: 'Online payment opens soon.' })
    expect(quote({ onlinePaymentsEnabled: true }).methods.upi).toEqual({ available: true })
  })
  it('turns COD off when the owners switch it off', () => {
    expect(
      quote({ settings: settings({ cod: { enabled: false, fee: null, maxOrderValue: null } }) })
        .methods.cod.available,
    ).toBe(false)
  })
  it('turns COD off for a pincode without COD', () => {
    expect(quote({ pincode: pin({ codAvailable: false }) }).methods.cod.reason).toMatch(
      /not available at this pincode/,
    )
  })
  it('turns COD off for orders above the COD limit, counting shipping and the COD fee', () => {
    const s = settings({ cod: { enabled: true, fee: 4000, maxOrderValue: 60000 } })
    expect(quote({ settings: s }).methods.cod.available).toBe(false) // 54,900 + 6,000 + 4,000 = 64,900
    expect(
      quote({ settings: settings({ cod: { enabled: true, fee: 4000, maxOrderValue: 64900 } }) })
        .methods.cod.available,
    ).toBe(true)
  })
  it('turns COD off when the cart has a subscription', () => {
    const q = quote({ lines: [line({ mode: 'subscription' })] })
    expect(q.methods.cod).toEqual({ available: false, reason: 'Subscriptions are paid online.' })
  })
})

describe('computeQuote: problems that stop an order', () => {
  it('blocks everything while orders are closed', () => {
    expect(quote({ settings: settings({ ordersEnabled: false }) }).problems).toContain(
      'Orders open soon.',
    )
  })
  it('blocks an empty cart', () => {
    expect(quote({ lines: [] }).problems).toContain('Your cart is empty.')
  })
  it('blocks an order below the minimum order value', () => {
    expect(quote({ settings: settings({ minimumOrderValue: 100000 }) }).problems).toContain(
      'Your order is below the minimum order value.',
    )
  })
  it('blocks an unserviceable pincode with a clear message', () => {
    expect(quote({ pincode: pin({ pincode: '560001', serviceable: false }) }).problems).toContain(
      'We do not deliver to 560001 yet.',
    )
  })
  it('does not complain about a pincode that has not been entered yet', () => {
    expect(quote({ pincode: null }).problems).toEqual([])
  })
  it('blocks a payment method that is not available', () => {
    expect(quote({ paymentMethod: 'upi' }).problems).toContain('Online payment opens soon.')
  })
})
