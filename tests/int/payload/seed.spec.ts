import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { toSiteSettings } from '@/lib/site-settings'
import { seed } from '@/seed'

import { getTestPayload, resetDatabase } from './helpers'

let payload: Payload
beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(() => resetDatabase(payload))
afterAll(async () => payload?.db.destroy?.())

const counts = async () => ({
  products: (await payload.count({ collection: 'products' })).totalDocs,
  variants: (await payload.count({ collection: 'variants' })).totalDocs,
  media: (await payload.count({ collection: 'media' })).totalDocs,
  legal: (await payload.count({ collection: 'legal-pages' })).totalDocs,
})

describe('seed', () => {
  it('creates the starting content with placeholder prices and nothing for sale', async () => {
    await seed(payload)
    const c = await counts()
    expect(c).toMatchObject({ products: 2, variants: 3, legal: 5 })

    const variants = (await payload.find({ collection: 'variants', limit: 10 })).docs
    expect(variants.map((v) => v.label)).toEqual(['1 bottle', 'Pack of 3', 'Pack of 6'])
    expect(variants.every((v) => v.price == null && v.stock === 0)).toBe(true)

    const lite = (
      await payload.find({ collection: 'products', where: { slug: { equals: 'cold-brew-lite' } } })
    ).docs[0]!
    expect(lite.status).toBe('coming-soon')
    const brew = (
      await payload.find({ collection: 'products', where: { slug: { equals: 'cold-brew' } } })
    ).docs[0]!
    expect(brew.caffeineMg).toBe(140)
    expect(brew.subscriptionDiscountPercent).toBeNull()
    expect(brew.nutritionRows?.map((r) => r.label)).toContain('Sodium (mg)')
    expect(brew.images).toHaveLength(5)
  })

  it('is safe to run twice and never overwrites an owner edit', async () => {
    await seed(payload)
    const before = await counts()
    const brew = (
      await payload.find({ collection: 'products', where: { slug: { equals: 'cold-brew' } } })
    ).docs[0]!
    await payload.update({
      collection: 'products',
      id: brew.id,
      data: { shortDescription: 'Edited by the owners' },
    })
    await seed(payload)
    expect(await counts()).toEqual(before)
    const after = await payload.findByID({ collection: 'products', id: brew.id })
    expect(after.shortDescription).toBe('Edited by the owners')
  })

  it('--demo fills fake prices, stock and a subscription discount', async () => {
    await seed(payload, { demo: true })
    const v = (await payload.find({ collection: 'variants', where: { sku: { equals: 'CB-3' } } }))
      .docs[0]!
    expect(v.price).toBe(549)
    expect(v.stock).toBe(100)
    const settings = toSiteSettings(await payload.findGlobal({ slug: 'site-settings' }))
    expect(settings.ordersEnabled).toBe(true)
  })

  it('--demo on an already-seeded database fills only what is empty', async () => {
    await seed(payload)
    const three = (
      await payload.find({ collection: 'variants', where: { sku: { equals: 'CB-3' } } })
    ).docs[0]!
    await payload.update({ collection: 'variants', id: three.id, data: { price: 777, stock: 0 } })
    const six = (await payload.find({ collection: 'variants', where: { sku: { equals: 'CB-6' } } }))
      .docs[0]!
    await payload.update({ collection: 'variants', id: six.id, data: { price: 888, stock: 5 } })

    await seed(payload, { demo: true })

    const after = Object.fromEntries(
      (await payload.find({ collection: 'variants' })).docs.map((v) => [v.sku, v]),
    )
    expect(after['CB-1']).toMatchObject({ price: 199, stock: 100 }) // was empty: filled
    expect(after['CB-3']).toMatchObject({ price: 777, stock: 100 }) // owner price kept, empty stock filled
    expect(after['CB-6']).toMatchObject({ price: 888, stock: 5 }) // nothing empty: untouched
    const brew = (
      await payload.find({ collection: 'products', where: { slug: { equals: 'cold-brew' } } })
    ).docs[0]!
    expect(brew.subscriptionDiscountPercent).toBe(10)
  })

  it('leaves orders closed by default', async () => {
    await seed(payload)
    const settings = toSiteSettings(await payload.findGlobal({ slug: 'site-settings' }))
    expect(settings.ordersEnabled).toBe(false)
    expect(settings.announcement?.text).toBe('Free shipping over ₹XXX')
  })
})
