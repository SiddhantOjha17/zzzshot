import type { Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { asAdmin, getTestPayload, resetDatabase, sampleProduct } from './helpers'

let payload: Payload
beforeAll(async () => {
  payload = await getTestPayload()
})
beforeEach(() => resetDatabase(payload))
afterAll(async () => payload?.db.destroy?.())

const makeProduct = (over: Record<string, unknown> = {}) =>
  payload.create({ collection: 'products', data: sampleProduct(over) })

const makeVariant = async (over: Record<string, unknown> = {}) => {
  const existing = await payload.find({ collection: 'products', limit: 1 })
  const product = existing.docs[0] ?? (await makeProduct())
  return payload.create({
    collection: 'variants',
    data: { product: product.id, label: 'Pack of 3', bottles: 3, stock: 10, ...over } as never,
  })
}

describe('products', () => {
  it('builds the slug from the name', async () => {
    expect((await makeProduct({ name: 'Cold Brew Lite' })).slug).toBe('cold-brew-lite')
  })

  it('rejects a duplicate slug', async () => {
    await makeProduct()
    await expect(makeProduct()).rejects.toThrow()
  })

  it('rejects a slug that is not URL-safe', async () => {
    await expect(makeProduct({ slug: 'Cold Brew!' })).rejects.toThrow()
  })

  it('starts as coming soon so nothing is on sale by accident', async () => {
    const p = await payload.create({ collection: 'products', data: { name: 'New thing' } as never })
    expect(p.status).toBe('coming-soon')
  })
})

describe('variants', () => {
  it('accepts a price in rupees with paise and an empty price', async () => {
    expect((await makeVariant({ price: 499.5 })).price).toBe(499.5)
    expect((await makeVariant({ price: null, sku: 'X' })).price).toBeNull()
  })

  it('rejects more than two decimal places and negative prices', async () => {
    await expect(makeVariant({ price: 499.505 })).rejects.toThrow()
    await expect(makeVariant({ price: -1 })).rejects.toThrow()
  })

  it('rejects fractional bottles and negative or fractional stock', async () => {
    await expect(makeVariant({ bottles: 1.5 })).rejects.toThrow()
    await expect(makeVariant({ bottles: 0 })).rejects.toThrow()
    await expect(makeVariant({ stock: -1 })).rejects.toThrow()
    await expect(makeVariant({ stock: 2.5 })).rejects.toThrow()
  })

  it('defaults to zero stock, not paused', async () => {
    const v = await makeVariant({ stock: undefined })
    expect(v.stock).toBe(0)
    expect(v.paused).toBe(false)
  })

  it('rejects a duplicate SKU', async () => {
    await makeVariant({ sku: 'CB-3' })
    await expect(makeVariant({ sku: 'CB-3' })).rejects.toThrow()
  })
})

describe('discount codes', () => {
  const make = (over: Record<string, unknown> = {}) =>
    payload.create({
      collection: 'discount-codes',
      data: { code: 'welcome10', kind: 'percent', percentOff: 10, ...over } as never,
    })

  it('saves codes in capitals and trims them', async () => {
    expect((await make({ code: '  welcome10 ' })).code).toBe('WELCOME10')
  })

  it('treats codes as case-insensitive duplicates', async () => {
    await make()
    await expect(make({ code: 'WELCOME10' })).rejects.toThrow()
  })

  it('rejects odd characters', async () => {
    await expect(make({ code: 'two words' })).rejects.toThrow()
  })

  it('starts with zero uses', async () => {
    expect((await make()).usedCount).toBe(0)
  })
})

describe('pincodes', () => {
  const make = (pincode: string) =>
    payload.create({ collection: 'pincodes', data: { pincode } as never })

  it('accepts a 6-digit pincode and rejects bad ones', async () => {
    expect((await make('400001')).serviceable).toBe(true)
    for (const bad of ['40000', '4000011', '012345', 'abcdef'])
      await expect(make(bad)).rejects.toThrow()
  })

  it('rejects duplicates', async () => {
    await make('400001')
    await expect(make('400001')).rejects.toThrow()
  })
})

describe('legal pages', () => {
  const body = (text: string) => ({
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          children: [
            { type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
          ],
        },
      ],
    },
  })

  it('builds the slug and stamps "last updated"', async () => {
    const page = await payload.create({
      collection: 'legal-pages',
      data: { title: 'Returns and refunds', body: body('a') } as never,
    })
    expect(page.slug).toBe('returns-and-refunds')
    expect(page.lastUpdated).toBeTruthy()
  })

  it('moves "last updated" when the text changes, not otherwise', async () => {
    const page = await payload.create({
      collection: 'legal-pages',
      data: { title: 'Terms', body: body('a'), lastUpdated: '2020-01-01T00:00:00.000Z' } as never,
    })
    const same = await payload.update({
      collection: 'legal-pages',
      id: page.id,
      data: { title: 'Terms of sale' },
    })
    expect(same.lastUpdated).toBe('2020-01-01T00:00:00.000Z')
    const changed = await payload.update({
      collection: 'legal-pages',
      id: page.id,
      data: { body: body('b') } as never,
    })
    expect(new Date(changed.lastUpdated!).getFullYear()).toBeGreaterThan(2020)
  })
})

describe('admin-only deletes', () => {
  it('lets an admin delete a product through the API rules', async () => {
    const p = await makeProduct()
    await expect(
      payload.delete({ collection: 'products', id: p.id, user: asAdmin, overrideAccess: false }),
    ).resolves.toBeTruthy()
  })
})
