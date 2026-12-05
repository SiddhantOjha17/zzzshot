import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { hashIp, OTP, sendOtp, verifyOtp } from '@/lib/otp'
import type { OtpSender } from '@/lib/otp'
import { getOtpSender } from '@/lib/otp-sender'
import { buildQuote, placeOrder } from '@/lib/checkout'
import type { PlaceOrderInput } from '@/lib/checkout-schema'
import { seed } from '@/seed'

import { getTestPayload, resetDatabase } from './helpers'

let payload: Payload
beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(() => resetDatabase(payload))
afterAll(async () => payload?.db.destroy?.())

const SECRET = 'test-secret-test-secret-test-secret-123'
const PHONE = '9876543210'

function recordingSender() {
  const sent: { phone: string; code: string }[] = []
  const sender: OtpSender = { send: async (phone, code) => void sent.push({ phone, code }) }
  return { sender, sent }
}
const t = (ms: number) => new Date(Date.UTC(2026, 11, 5, 10, 0, 0) + ms)

describe('OTP: sending', () => {
  it('sends a 6-digit code and stores only its hash', async () => {
    const { sender, sent } = recordingSender()
    const r = await sendOtp(payload, {
      phone: PHONE,
      ipHash: null,
      sender,
      secret: SECRET,
      now: t(0),
    })
    expect(r).toMatchObject({ ok: true, expiresInSeconds: 300, resendInSeconds: 30 })
    expect(sent).toHaveLength(1)
    expect(sent[0]!.code).toMatch(/^\d{6}$/)
    const row = (await payload.find({ collection: 'otp-challenges' })).docs[0]!
    expect(row.codeHash).not.toContain(sent[0]!.code)
    expect(JSON.stringify(row)).not.toContain(sent[0]!.code)
  })

  it('does nothing and says so when no SMS provider is connected', async () => {
    const r = await sendOtp(payload, { phone: PHONE, ipHash: null, sender: null, secret: SECRET })
    expect(r).toEqual({ ok: false, reason: 'unavailable' })
    expect((await payload.count({ collection: 'otp-challenges' })).totalDocs).toBe(0)
  })

  it('removes the code again if delivery fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const broken: OtpSender = { send: async () => Promise.reject(new Error('gateway down')) }
    const r = await sendOtp(payload, { phone: PHONE, ipHash: null, sender: broken, secret: SECRET })
    expect(r).toEqual({ ok: false, reason: 'unavailable' })
    expect((await payload.count({ collection: 'otp-challenges' })).totalDocs).toBe(0)
  })

  it('makes people wait 30 seconds between codes', async () => {
    const { sender } = recordingSender()
    await sendOtp(payload, { phone: PHONE, ipHash: null, sender, secret: SECRET, now: t(0) })
    const early = await sendOtp(payload, {
      phone: PHONE,
      ipHash: null,
      sender,
      secret: SECRET,
      now: t(10_000),
    })
    expect(early).toEqual({ ok: false, reason: 'wait', retryAfterSeconds: 20 })
    const later = await sendOtp(payload, {
      phone: PHONE,
      ipHash: null,
      sender,
      secret: SECRET,
      now: t(31_000),
    })
    expect(later.ok).toBe(true)
  })

  it('allows at most 5 codes per phone per hour', async () => {
    const { sender } = recordingSender()
    for (let i = 0; i < OTP.perPhonePerHour; i++) {
      expect(
        (
          await sendOtp(payload, {
            phone: PHONE,
            ipHash: null,
            sender,
            secret: SECRET,
            now: t(i * 31_000),
          })
        ).ok,
      ).toBe(true)
    }
    const sixth = await sendOtp(payload, {
      phone: PHONE,
      ipHash: null,
      sender,
      secret: SECRET,
      now: t(6 * 31_000),
    })
    expect(sixth).toMatchObject({ ok: false, reason: 'too-many' })
    // An hour after the first one, sending works again.
    const after = await sendOtp(payload, {
      phone: PHONE,
      ipHash: null,
      sender,
      secret: SECRET,
      now: t(3_600_000 + 5_000),
    })
    expect(after.ok).toBe(true)
  })

  it('limits how many different phones one address can ask for', async () => {
    const { sender } = recordingSender()
    const ip = hashIp('203.0.113.7', SECRET)
    for (let i = 0; i < OTP.perIpPerHour; i++) {
      const r = await sendOtp(payload, {
        phone: `98765${String(10000 + i)}`,
        ipHash: ip,
        sender,
        secret: SECRET,
        now: t(i * 1000),
      })
      expect(r.ok).toBe(true)
    }
    const over = await sendOtp(payload, {
      phone: '9000000000',
      ipHash: ip,
      sender,
      secret: SECRET,
      now: t(60_000),
    })
    expect(over).toMatchObject({ ok: false, reason: 'too-many' })
    const other = await sendOtp(payload, {
      phone: '9000000001',
      ipHash: hashIp('198.51.100.1', SECRET),
      sender,
      secret: SECRET,
      now: t(60_000),
    })
    expect(other.ok).toBe(true)
  })
})

describe('OTP: verifying', () => {
  async function sendAndGetCode(now = t(0)) {
    const { sender, sent } = recordingSender()
    await sendOtp(payload, { phone: PHONE, ipHash: null, sender, secret: SECRET, now })
    return sent[sent.length - 1]!.code
  }

  it('signs in with the right code, creating the customer', async () => {
    const code = await sendAndGetCode()
    const r = await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(60_000) })
    expect(r.ok).toBe(true)
    const customers = await payload.find({ collection: 'customers' })
    expect(customers.docs).toHaveLength(1)
    expect(customers.docs[0]!.phone).toBe(PHONE)
    expect(r.ok && r.customerId).toBe(customers.docs[0]!.id)
  })

  it('reuses the same customer on the next sign-in', async () => {
    const first = await verifyOtp(payload, {
      phone: PHONE,
      code: await sendAndGetCode(t(0)),
      secret: SECRET,
      now: t(1000),
    })
    const second = await verifyOtp(payload, {
      phone: PHONE,
      code: await sendAndGetCode(t(60_000)),
      secret: SECRET,
      now: t(61_000),
    })
    expect(first.ok && second.ok && first.customerId === second.customerId).toBe(true)
    expect((await payload.count({ collection: 'customers' })).totalDocs).toBe(1)
  })

  it('refuses a code that has already been used', async () => {
    const code = await sendAndGetCode()
    await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(1000) })
    expect(await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(2000) })).toEqual({
      ok: false,
      reason: 'no-code',
    })
  })

  it('refuses a wrong code and counts down the tries, then locks even for the right code', async () => {
    const code = await sendAndGetCode()
    const wrong = code === '000000' ? '111111' : '000000'
    for (let i = 1; i <= OTP.maxAttempts; i++) {
      const r = await verifyOtp(payload, {
        phone: PHONE,
        code: wrong,
        secret: SECRET,
        now: t(i * 1000),
      })
      expect(r).toEqual({ ok: false, reason: 'wrong', attemptsLeft: OTP.maxAttempts - i })
    }
    expect(
      await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(10_000) }),
    ).toEqual({ ok: false, reason: 'locked' })
    expect((await payload.count({ collection: 'customers' })).totalDocs).toBe(0)
  })

  it('refuses an expired code', async () => {
    const code = await sendAndGetCode()
    expect(
      await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(OTP.ttlMs + 1000) }),
    ).toEqual({ ok: false, reason: 'expired' })
  })

  it('only the newest code works', async () => {
    const old = await sendAndGetCode(t(0))
    const fresh = await sendAndGetCode(t(40_000))
    if (old !== fresh) {
      const r = await verifyOtp(payload, {
        phone: PHONE,
        code: old,
        secret: SECRET,
        now: t(41_000),
      })
      expect(r.ok).toBe(false)
    }
    expect(
      (await verifyOtp(payload, { phone: PHONE, code: fresh, secret: SECRET, now: t(42_000) })).ok,
    ).toBe(true)
  })

  it('rejects malformed codes and unknown phones without crashing', async () => {
    await sendAndGetCode()
    for (const code of ['', '12345', 'abcdef', '1234567', ' 12345']) {
      expect(
        (await verifyOtp(payload, { phone: PHONE, code, secret: SECRET, now: t(1000) })).ok,
      ).toBe(false)
    }
    expect(
      await verifyOtp(payload, { phone: '9000000009', code: '123456', secret: SECRET }),
    ).toEqual({ ok: false, reason: 'no-code' })
  })

  it('a code for one phone never signs in another', async () => {
    const code = await sendAndGetCode()
    expect((await verifyOtp(payload, { phone: '9111111111', code, secret: SECRET })).ok).toBe(false)
  })
})

describe('getOtpSender', () => {
  const base = { NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' }
  it('is not connected unless a provider is configured', () => {
    expect(getOtpSender(base)).toBeNull()
  })
  it('provides the console sender for local development', () => {
    expect(getOtpSender({ ...base, OTP_PROVIDER: 'console' })).not.toBeNull()
  })
  it('refuses the console sender on a real site', () => {
    expect(() =>
      getOtpSender({ NEXT_PUBLIC_SITE_URL: 'https://thezzzshot.com', OTP_PROVIDER: 'console' }),
    ).toThrow(/local development only/)
  })
})

// ---------------------------------------------------------------- orders
async function demoShop() {
  await seed(payload, { demo: true })
  const variants = (await payload.find({ collection: 'variants', limit: 10, depth: 0 })).docs
  const id = (sku: string) => String(variants.find((v) => v.sku === sku)!.id)
  const customer = await payload.create({
    collection: 'customers',
    data: { phone: PHONE } as never,
  })
  return { id, one: id('CB-1'), three: id('CB-3'), six: id('CB-6'), customer }
}

const address = {
  fullName: 'Asha Rao',
  pincode: '400001',
  line1: '12 Marine View',
  line2: 'Colaba',
  city: 'Mumbai',
  state: 'Maharashtra' as const,
  type: 'home' as const,
}
let keyN = 0
const order = (
  lines: PlaceOrderInput['lines'],
  over: Partial<PlaceOrderInput> = {},
): PlaceOrderInput => ({
  lines,
  address,
  saveAddress: true,
  paymentMethod: 'cod',
  idempotencyKey: `test-key-${++keyN}-xxxxxxxx`,
  ...over,
})
const oneTime = (variantId: string, quantity = 1) => ({
  variantId,
  mode: 'one-time' as const,
  frequencyLabel: null,
  quantity,
})

const stockOf = async (sku: string) =>
  (await payload.find({ collection: 'variants', where: { sku: { equals: sku } }, depth: 0 }))
    .docs[0]!.stock

describe('placeOrder', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

  it('creates a confirmed COD order with a full snapshot and reduces stock', async () => {
    const s = await demoShop()
    const r = await placeOrder(payload, s.customer.id, order([oneTime(s.three, 2)]))
    expect(r.ok).toBe(true)
    const o = (await payload.find({ collection: 'orders', depth: 0 })).docs[0]!
    expect(o).toMatchObject({
      status: 'confirmed',
      contactPhone: PHONE,
      payment: { method: 'cod', status: 'unpaid' },
      totals: { subtotal: 1098, shipping: 0, codFee: 40, total: 1138 }, // 2 x 549, over the 999 free-shipping line, + COD fee
    })
    expect(o.items?.[0]).toMatchObject({
      productName: 'Cold Brew',
      packLabel: 'Pack of 3',
      quantity: 2,
      unitPrice: 549,
    })
    expect(o.shippingAddress).toMatchObject({ fullName: 'Asha Rao', pincode: '400001' })
    expect(await stockOf('CB-3')).toBe(98)
  })

  it('charges shipping below the free-shipping line', async () => {
    const s = await demoShop()
    await placeOrder(payload, s.customer.id, order([oneTime(s.one)]))
    const o = (await payload.find({ collection: 'orders', depth: 0 })).docs[0]!
    expect(o.totals).toMatchObject({ subtotal: 199, shipping: 60, codFee: 40, total: 299 })
  })

  it('prices from the database: a pack the shopper edited to look cheaper still costs what it costs', async () => {
    const s = await demoShop()
    const tampered = { ...oneTime(s.six), price: 1, unitPrice: 1 } as never
    await placeOrder(payload, s.customer.id, order([tampered]))
    const o = (await payload.find({ collection: 'orders', depth: 0 })).docs[0]!
    expect(o.items?.[0]?.unitPrice).toBe(999)
  })

  it('returns the same order for a retry with the same key and takes stock only once', async () => {
    const s = await demoShop()
    const input = order([oneTime(s.three)])
    const a = await placeOrder(payload, s.customer.id, input)
    const b = await placeOrder(payload, s.customer.id, input)
    expect(a.ok && b.ok && a.orderNumber === b.orderNumber).toBe(true)
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(1)
    expect(await stockOf('CB-3')).toBe(99)
  })

  it('handles the same checkout submitted twice at once: one order, stock taken once', async () => {
    const s = await demoShop()
    const input = order([oneTime(s.three)])
    const [a, b] = await Promise.all([
      placeOrder(payload, s.customer.id, input),
      placeOrder(payload, s.customer.id, input),
    ])
    expect(a.ok && b.ok).toBe(true)
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(1)
    expect(await stockOf('CB-3')).toBe(99)
  })

  it('refuses while orders are closed, and changes nothing', async () => {
    const s = await demoShop()
    await payload.updateGlobal({ slug: 'site-settings', data: { ordersEnabled: false } })
    const r = await placeOrder(payload, s.customer.id, order([oneTime(s.three)]))
    expect(r).toMatchObject({ ok: false, code: 'closed' })
    expect(await stockOf('CB-3')).toBe(100)
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(0)
  })

  it('refuses a pincode that is not serviceable or not on the list', async () => {
    const s = await demoShop()
    for (const pincode of ['560001', '999999']) {
      const r = await placeOrder(
        payload,
        s.customer.id,
        order([oneTime(s.three)], { address: { ...address, pincode } }),
      )
      expect(r).toMatchObject({ ok: false, code: 'cannot-order' })
    }
    expect(await stockOf('CB-3')).toBe(100)
  })

  it('refuses COD where the pincode has no COD', async () => {
    const s = await demoShop()
    const r = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.three)], { address: { ...address, pincode: '400050' } }),
    )
    expect(r).toMatchObject({ ok: false, code: 'cannot-order' })
  })

  it('refuses online payment until it is connected', async () => {
    const s = await demoShop()
    const r = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.three)], { paymentMethod: 'upi' }),
    )
    expect(r).toMatchObject({
      ok: false,
      code: 'cannot-order',
      message: 'Online payment opens soon.',
    })
  })

  it('refuses a subscription for COD', async () => {
    const s = await demoShop()
    const sub = {
      variantId: s.three,
      mode: 'subscription' as const,
      frequencyLabel: '2 weeks',
      quantity: 1,
    }
    const r = await placeOrder(payload, s.customer.id, order([sub]))
    expect(r).toMatchObject({ ok: false, code: 'cannot-order' })
  })

  it('sends the shopper back to their cart when it changed under them, without ordering', async () => {
    const s = await demoShop()
    const r = await placeOrder(payload, s.customer.id, order([oneTime('999999'), oneTime(s.three)]))
    expect(r).toMatchObject({ ok: false, code: 'cart-changed' })
    expect(r.ok === false && r.notices?.length).toBeGreaterThan(0)
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(0)
  })

  it('applies a discount code and counts its use', async () => {
    const s = await demoShop()
    await payload.create({
      collection: 'discount-codes',
      data: { code: 'save10', kind: 'percent', percentOff: 10 } as never,
    })
    const r = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.six)], { discountCode: 'Save10' }),
    )
    expect(r.ok).toBe(true)
    const o = (await payload.find({ collection: 'orders', depth: 0 })).docs[0]!
    expect(o).toMatchObject({
      discountCode: 'SAVE10',
      totals: { subtotal: 999, discount: 99.9, shipping: 60, codFee: 40, total: 999.1 },
    })
    expect((await payload.find({ collection: 'discount-codes' })).docs[0]!.usedCount).toBe(1)
  })

  it('refuses an invalid code and never takes stock', async () => {
    const s = await demoShop()
    const r = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.three)], { discountCode: 'NOPE' }),
    )
    expect(r).toMatchObject({ ok: false, code: 'discount', message: 'This code is not valid.' })
    expect(await stockOf('CB-3')).toBe(100)
  })

  it('does not let a "first order only" code be used twice by the same customer', async () => {
    const s = await demoShop()
    await payload.create({
      collection: 'discount-codes',
      data: { code: 'FIRST', kind: 'fixed', amountOff: 50, firstOrderOnly: true } as never,
    })
    expect(
      (
        await placeOrder(
          payload,
          s.customer.id,
          order([oneTime(s.three)], { discountCode: 'FIRST' }),
        )
      ).ok,
    ).toBe(true)
    const again = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.three)], { discountCode: 'FIRST' }),
    )
    expect(again).toMatchObject({
      ok: false,
      code: 'discount',
      message: 'This code is for first orders only.',
    })
  })

  it('saves the address and the name for next time, once', async () => {
    const s = await demoShop()
    await placeOrder(payload, s.customer.id, order([oneTime(s.three)]))
    await placeOrder(payload, s.customer.id, order([oneTime(s.three)]))
    const saved = await payload.find({ collection: 'addresses', depth: 0 })
    expect(saved.docs).toHaveLength(1)
    expect(saved.docs[0]).toMatchObject({ pincode: '400001', isDefault: true })
    expect((await payload.findByID({ collection: 'customers', id: s.customer.id })).name).toBe(
      'Asha Rao',
    )
  })

  it('does not save the address when asked not to', async () => {
    const s = await demoShop()
    await placeOrder(payload, s.customer.id, order([oneTime(s.three)], { saveAddress: false }))
    expect((await payload.count({ collection: 'addresses' })).totalDocs).toBe(0)
  })
})

describe('stock under pressure', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}))

  it('never oversells: 8 shoppers fight for 5 packs, exactly 5 win', async () => {
    const s = await demoShop()
    const variant = (
      await payload.find({ collection: 'variants', where: { sku: { equals: 'CB-3' } } })
    ).docs[0]!
    await payload.update({ collection: 'variants', id: variant.id, data: { stock: 5 } })
    const customers = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        payload.create({
          collection: 'customers',
          data: { phone: `98000000${String(10 + i)}` } as never,
        }),
      ),
    )
    const results = await Promise.all(
      customers.map((c) => placeOrder(payload, c.id, order([oneTime(s.three)]))),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(5)
    const lost = results.filter((r) => !r.ok)
    expect(lost).toHaveLength(3)
    // Whether the loser was stopped at pricing (already sold out) or at the last moment, it is told the pack is gone.
    expect(
      lost.every((r) => (!r.ok && r.code === 'cart-changed') || (!r.ok && r.code === 'sold-out')),
    ).toBe(true)
    expect(await stockOf('CB-3')).toBe(0)
    expect((await payload.count({ collection: 'orders' })).totalDocs).toBe(5)
  })

  it('does not take stock for part of an order: if one pack is short, nothing is taken', async () => {
    const s = await demoShop()
    const six = (await payload.find({ collection: 'variants', where: { sku: { equals: 'CB-6' } } }))
      .docs[0]!
    await payload.update({ collection: 'variants', id: six.id, data: { stock: 1 } })
    const r = await placeOrder(
      payload,
      s.customer.id,
      order([oneTime(s.three, 2), oneTime(s.six, 2)]),
    )
    expect(r.ok).toBe(false)
    expect(await stockOf('CB-3')).toBe(100)
    expect(await stockOf('CB-6')).toBe(1)
  })

  it('a discount code with one use left goes to only one of two simultaneous shoppers', async () => {
    const s = await demoShop()
    await payload.create({
      collection: 'discount-codes',
      data: { code: 'ONCE', kind: 'fixed', amountOff: 50, maxUses: 1 } as never,
    })
    const other = await payload.create({
      collection: 'customers',
      data: { phone: '9811111111' } as never,
    })
    const [a, b] = await Promise.all([
      placeOrder(payload, s.customer.id, order([oneTime(s.three)], { discountCode: 'ONCE' })),
      placeOrder(payload, other.id, order([oneTime(s.three)], { discountCode: 'ONCE' })),
    ])
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1)
    expect((await payload.find({ collection: 'discount-codes' })).docs[0]!.usedCount).toBe(1)
    // The one who lost the code did not keep any stock.
    expect(await stockOf('CB-3')).toBe(99)
  })
})

describe('buildQuote', () => {
  it('quotes a cart and explains a pincode problem without needing a login', async () => {
    const s = await demoShop()
    const { quote } = await buildQuote(payload, {
      lines: [oneTime(s.three)],
      pincode: '560001',
      paymentMethod: null,
      discountCode: null,
      customerId: null,
    })
    expect(quote.subtotal).toBe(54900)
    expect(quote.problems).toContain('We do not deliver to 560001 yet.')
  })
})
