import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { asAdmin, asCustomer, getTestPayload, resetDatabase } from './helpers'

let payload: Payload
beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(() => resetDatabase(payload))
afterAll(async () => payload?.db.destroy?.())

async function makeCustomer(phone = '9876543210') {
  return payload.create({ collection: 'customers', data: { phone } as never })
}

const orderData = (customer: number | string, over: Record<string, unknown> = {}) =>
  ({
    customer,
    contactPhone: '9876543210',
    items: [
      {
        productName: 'Cold Brew',
        packLabel: 'Pack of 3',
        quantity: 1,
        unitPrice: 549,
        purchaseMode: 'one-time',
      },
    ],
    totals: { subtotal: 549, total: 549 },
    payment: { method: 'upi', status: 'unpaid' },
    shippingAddress: {
      fullName: 'A',
      line1: '1',
      line2: '2',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
    },
    ...over,
  }) as never

describe('orders', () => {
  it('gets a ZZZ- order number automatically, with no look-alike characters', async () => {
    const c = await makeCustomer()
    const o = await payload.create({ collection: 'orders', data: orderData(c.id) })
    expect(o.orderNumber).toMatch(/^ZZZ-[A-HJ-NP-Z2-9]{5}$/)
    expect(o.status).toBe('awaiting-payment')
  })

  it('gives every order its own number', async () => {
    const c = await makeCustomer()
    const a = await payload.create({ collection: 'orders', data: orderData(c.id) })
    const b = await payload.create({ collection: 'orders', data: orderData(c.id) })
    expect(a.orderNumber).not.toBe(b.orderNumber)
  })

  it('refuses an order with no items', async () => {
    const c = await makeCustomer()
    await expect(
      payload.create({ collection: 'orders', data: orderData(c.id, { items: [] }) }),
    ).rejects.toThrow()
  })

  it('can never be deleted, not even by an admin', async () => {
    const c = await makeCustomer()
    const o = await payload.create({ collection: 'orders', data: orderData(c.id) })
    await expect(
      payload.delete({ collection: 'orders', id: o.id, user: asAdmin, overrideAccess: false }),
    ).rejects.toThrow()
  })
})

describe('customers and addresses', () => {
  it('validates the phone number and keeps it unique', async () => {
    await makeCustomer('9876543210')
    await expect(makeCustomer('9876543210')).rejects.toThrow()
    for (const bad of ['1234567890', '98765', '+919876543210'])
      await expect(makeCustomer(bad)).rejects.toThrow()
  })

  it('validates the pincode on an address', async () => {
    const c = await makeCustomer()
    const base = {
      customer: c.id,
      fullName: 'A',
      line1: '1',
      line2: '2',
      city: 'Mumbai',
      state: 'Maharashtra',
    }
    await expect(
      payload.create({ collection: 'addresses', data: { ...base, pincode: '123' } as never }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'addresses', data: { ...base, pincode: '400001' } as never }),
    ).resolves.toBeTruthy()
  })
})

describe('newsletter and notify-me sign-ups', () => {
  const sign = (email: string, extra: Record<string, unknown> = {}) =>
    payload.create({ collection: 'subscribers', data: { email, ...extra } as never })

  it('keeps one newsletter row per email, ignoring case and spaces', async () => {
    await sign('Fan@Example.com')
    await expect(sign('  fan@example.com ')).rejects.toThrow()
  })

  it('allows the same email to also ask to be notified about a product', async () => {
    const product = await payload.create({
      collection: 'products',
      data: { name: 'Lite' } as never,
    })
    await sign('fan@example.com')
    await expect(
      sign('fan@example.com', { source: 'notify', product: product.id }),
    ).resolves.toBeTruthy()
    await expect(
      sign('fan@example.com', { source: 'notify', product: product.id }),
    ).rejects.toThrow()
  })
})

describe('who can read what through the API', () => {
  async function seedSomeData() {
    const c = await makeCustomer()
    await payload.create({ collection: 'orders', data: orderData(c.id) })
    await payload.create({
      collection: 'discount-codes',
      data: { code: 'SECRET10', kind: 'percent', percentOff: 10 } as never,
    })
    await payload.create({ collection: 'pincodes', data: { pincode: '400001' } as never })
    await payload.create({ collection: 'subscribers', data: { email: 'a@b.co' } as never })
    await payload.create({
      collection: 'addresses',
      data: {
        customer: c.id,
        fullName: 'A',
        line1: '1',
        line2: '2',
        city: 'M',
        state: 'S',
        pincode: '400001',
      } as never,
    })
  }

  const private_ = [
    'orders',
    'customers',
    'addresses',
    'subscriptions',
    'discount-codes',
    'pincodes',
    'subscribers',
  ] as const

  it.each(private_)('hides %s from visitors and from signed-in customers', async (collection) => {
    await seedSomeData()
    await expect(payload.find({ collection, overrideAccess: false })).rejects.toThrow()
    await expect(
      payload.find({ collection, overrideAccess: false, user: asCustomer }),
    ).rejects.toThrow()
  })

  it.each(private_)('lets admins read %s', async (collection) => {
    await seedSomeData()
    await expect(
      payload.find({ collection, overrideAccess: false, user: asAdmin }),
    ).resolves.toBeTruthy()
  })

  it('does not let visitors create orders, codes or sign-ups directly', async () => {
    const c = await makeCustomer()
    await expect(
      payload.create({ collection: 'orders', data: orderData(c.id), overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'discount-codes',
        data: { code: 'FREE100', kind: 'percent', percentOff: 100 } as never,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('shows visitors products but hides hidden ones', async () => {
    await payload.create({
      collection: 'products',
      data: { name: 'Shown', status: 'available' } as never,
    })
    await payload.create({
      collection: 'products',
      data: { name: 'Secret', status: 'hidden' } as never,
    })
    const visitor = await payload.find({ collection: 'products', overrideAccess: false })
    expect(visitor.docs.map((d) => d.name)).toEqual(['Shown'])
    const admin = await payload.find({
      collection: 'products',
      overrideAccess: false,
      user: asAdmin,
    })
    expect(admin.docs).toHaveLength(2)
  })

  it('keeps stock numbers and the pause switch out of the public API', async () => {
    const product = await payload.create({
      collection: 'products',
      data: { name: 'P', status: 'available' } as never,
    })
    await payload.create({
      collection: 'variants',
      data: { product: product.id, label: 'One', bottles: 1, stock: 7, paused: true } as never,
    })
    const visitor = (await payload.find({ collection: 'variants', overrideAccess: false })).docs[0]!
    expect(visitor.label).toBe('One')
    expect(visitor).not.toHaveProperty('stock')
    expect(visitor).not.toHaveProperty('paused')
    const admin = (
      await payload.find({ collection: 'variants', overrideAccess: false, user: asAdmin })
    ).docs[0]!
    expect(admin.stock).toBe(7)
  })

  it('lets visitors read the settings but not change them', async () => {
    await expect(
      payload.findGlobal({ slug: 'site-settings', overrideAccess: false }),
    ).resolves.toBeTruthy()
    await expect(
      payload.updateGlobal({
        slug: 'site-settings',
        data: { ordersEnabled: true },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})
