import { describe, expect, it } from 'vitest'

import { buildCartLine } from '@/lib/cart-line'
import { relativeMediaUrl, subscriptionPrice, toPack, toProductView } from '@/lib/catalogue'
import type { Product, Variant } from '@/payload-types'

const variant = (over: Partial<Variant> = {}): Variant =>
  ({
    id: 1,
    product: 1,
    label: 'Pack of 3',
    bottles: 3,
    price: 549,
    stock: 10,
    paused: false,
    sortOrder: 0,
    updatedAt: '',
    createdAt: '',
    ...over,
  }) as Variant

const product = (over: Partial<Product> = {}): Product =>
  ({
    id: 1,
    name: 'Cold Brew',
    slug: 'cold-brew',
    status: 'available',
    volumeMl: 60,
    caffeineMg: 140,
    subscriptionDiscountPercent: 10,
    updatedAt: '',
    createdAt: '',
    ...over,
  }) as Product

describe('subscriptionPrice', () => {
  it('takes the percentage off, rounded to the nearest paisa', () => {
    expect(subscriptionPrice(54900, 10)).toBe(49410)
    expect(subscriptionPrice(19900, 15)).toBe(16915)
    expect(subscriptionPrice(10001, 33)).toBe(6701)
  })
  it('is null when the price or the discount is not set', () => {
    expect(subscriptionPrice(null, 10)).toBeNull()
    expect(subscriptionPrice(54900, null)).toBeNull()
  })
  it('treats 0% as the full price and 100% as free', () => {
    expect(subscriptionPrice(54900, 0)).toBe(54900)
    expect(subscriptionPrice(54900, 100)).toBe(0)
  })
})

describe('relativeMediaUrl', () => {
  it('keeps only the path and query of an absolute URL', () => {
    expect(relativeMediaUrl('http://localhost:3000/api/media/file/a.jpg')).toBe(
      '/api/media/file/a.jpg',
    )
    expect(relativeMediaUrl('https://thezzzshot.com/api/media/file/a.jpg?t=1')).toBe(
      '/api/media/file/a.jpg?t=1',
    )
  })
  it('leaves a relative path alone', () => {
    expect(relativeMediaUrl('/api/media/file/a.jpg')).toBe('/api/media/file/a.jpg')
  })
})

describe('toPack', () => {
  it('converts rupees to paise and is buyable with stock and a price', () => {
    const p = toPack(variant(), 10)
    expect(p).toMatchObject({
      price: 54900,
      subscriptionPrice: 49410,
      soldOut: false,
      buyable: true,
    })
  })
  it('is sold out at zero stock, or when paused even with stock', () => {
    expect(toPack(variant({ stock: 0 }), null).soldOut).toBe(true)
    expect(toPack(variant({ paused: true, stock: 50 }), null)).toMatchObject({
      soldOut: true,
      buyable: false,
    })
  })
  it('caps the quantity at the per-line limit and at what is in stock, without exposing stock', () => {
    expect(toPack(variant({ stock: 500 }), null).maxQuantity).toBe(10)
    expect(toPack(variant({ stock: 3 }), null).maxQuantity).toBe(3)
    expect(toPack(variant({ stock: 0 }), null).maxQuantity).toBe(0)
    expect(toPack(variant({ stock: 50, paused: true }), null).maxQuantity).toBe(0)
    expect(toPack(variant({ stock: 3 }), null)).not.toHaveProperty('stock')
  })

  it('cannot be bought without a price, even with stock', () => {
    expect(toPack(variant({ price: null }), 10)).toMatchObject({
      price: null,
      soldOut: false,
      buyable: false,
    })
  })
  it('has no subscription price when the product has no discount', () => {
    expect(toPack(variant(), null).subscriptionPrice).toBeNull()
  })
})

describe('toProductView', () => {
  it('orders packs by sort order then size and only includes this product', () => {
    const view = toProductView(product(), [
      variant({ id: 3, label: 'Pack of 6', bottles: 6, sortOrder: 3 }),
      variant({ id: 1, label: '1 bottle', bottles: 1, sortOrder: 1 }),
      variant({ id: 9, product: 2, label: 'Other product', bottles: 1 }),
      variant({ id: 2, label: 'Pack of 3', bottles: 3, sortOrder: 2 }),
    ])
    expect(view.packs.map((p) => p.label)).toEqual(['1 bottle', 'Pack of 3', 'Pack of 6'])
  })

  it('finds the cheapest pack and the cheapest bottle, ignoring unpriced packs', () => {
    const view = toProductView(product(), [
      variant({ id: 1, bottles: 1, price: 199 }),
      variant({ id: 2, bottles: 3, price: 549 }),
      variant({ id: 3, bottles: 6, price: 999 }),
      variant({ id: 4, bottles: 12, price: null }),
    ])
    expect(view.fromPrice).toBe(19900)
    expect(view.fromPerBottle).toBe(16650)
  })

  it('has no "from" price when nothing is priced yet', () => {
    const view = toProductView(product(), [variant({ price: null })])
    expect(view.fromPrice).toBeNull()
    expect(view.fromPerBottle).toBeNull()
  })

  it('keeps an unset discount as null (the XX% placeholder), never 0', () => {
    expect(
      toProductView(product({ subscriptionDiscountPercent: null }), []).subscriptionDiscountPercent,
    ).toBeNull()
  })

  it('maps coming-soon and fills safe defaults for empty content', () => {
    const view = toProductView(product({ status: 'coming-soon' }), [])
    expect(view.status).toBe('coming-soon')
    expect(view.images).toEqual([])
    expect(view.nutrition.rows).toEqual([])
    expect(view.nutrition.servingSize).toBe('60 ml')
    expect(view.packs).toEqual([])
  })

  it('reads image URLs from populated media and skips unpopulated ones', () => {
    const view = toProductView(
      product({
        images: [
          {
            image: {
              id: 1,
              alt: 'One bottle',
              url: '/api/media/file/a.jpg',
              width: 10,
              height: 20,
            } as never,
          },
          { image: 7 },
        ],
      }),
      [],
    )
    expect(view.images).toEqual([
      { src: '/api/media/file/a.jpg', alt: 'One bottle', width: 10, height: 20 },
    ])
  })
})

describe('buildCartLine', () => {
  const view = toProductView(product(), [variant()])
  const pack = view.packs[0]!

  it('uses the one-time price for a one-time purchase', () => {
    const line = buildCartLine({ product: view, pack, mode: 'one-time' })
    expect(line).toMatchObject({
      id: '1:one-time',
      unitPrice: 54900,
      frequencyLabel: null,
      canSubscribe: true,
      discountPercent: 10,
    })
  })

  it('uses the subscription price and frequency for a subscription', () => {
    const line = buildCartLine({
      product: view,
      pack,
      mode: 'subscription',
      frequencyLabel: '2 weeks',
      quantity: 2,
    })
    expect(line).toMatchObject({
      id: '1:subscription:2 weeks',
      unitPrice: 49410,
      compareAtUnitPrice: 54900,
      frequencyLabel: '2 weeks',
      quantity: 2,
    })
  })

  it('cannot be switched to a subscription when the product has no discount', () => {
    const plain = toProductView(product({ subscriptionDiscountPercent: null }), [variant()])
    expect(
      buildCartLine({ product: plain, pack: plain.packs[0]!, mode: 'one-time' }).canSubscribe,
    ).toBe(false)
  })

  it('falls back to a bundled photo when there is none', () => {
    expect(buildCartLine({ product: view, pack, mode: 'one-time' }).imageSrc).toBe(
      '/images/bottle-single.jpg',
    )
  })
})
