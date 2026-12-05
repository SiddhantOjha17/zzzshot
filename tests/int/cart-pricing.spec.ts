import { describe, expect, it } from 'vitest'

import { lineId, MAX_LINE_QUANTITY } from '@/lib/cart'
import type { StoredLine } from '@/lib/cart'
import { priceCart } from '@/lib/cart-pricing'
import {
  CART_STORAGE_KEY,
  MAX_CART_LINES,
  parseStoredCart,
  serializeCart,
} from '@/lib/cart-storage'
import { toProductView } from '@/lib/catalogue'
import type { Product, Variant } from '@/payload-types'

const variant = (id: number, bottles: number, over: Partial<Variant> = {}): Variant =>
  ({
    id,
    product: 1,
    label: bottles === 1 ? '1 bottle' : `Pack of ${bottles}`,
    bottles,
    price: bottles * 200,
    stock: 50,
    paused: false,
    sortOrder: bottles,
    updatedAt: '',
    createdAt: '',
    ...over,
  }) as Variant

const product = (over: Partial<Product> = {}) =>
  ({
    id: 1,
    name: 'Cold Brew',
    slug: 'cold-brew',
    status: 'available',
    volumeMl: 60,
    subscriptionDiscountPercent: 10,
    updatedAt: '',
    createdAt: '',
    ...over,
  }) as Product

const catalogue = (
  p: Partial<Product> = {},
  variants: Variant[] = [variant(1, 1), variant(3, 3), variant(6, 6)],
) => [toProductView(product(p), variants)]

const FREQ = ['2 weeks', '4 weeks']
const line = (over: Partial<StoredLine> = {}): StoredLine => ({
  variantId: '3',
  mode: 'one-time',
  frequencyLabel: null,
  quantity: 1,
  ...over,
})

describe('lineId', () => {
  it('separates one-time from subscription and each subscription interval', () => {
    expect(lineId('3', 'one-time', null)).toBe('3:one-time')
    expect(lineId('3', 'subscription', '2 weeks')).toBe('3:subscription:2 weeks')
    expect(lineId('3', 'subscription', '4 weeks')).not.toBe(lineId('3', 'subscription', '2 weeks'))
  })
})

describe('priceCart: prices come from the catalogue, never the browser', () => {
  it('prices a one-time line from the catalogue', () => {
    const { lines, notices } = priceCart([line({ quantity: 2 })], catalogue(), FREQ)
    expect(notices).toEqual([])
    expect(lines[0]).toMatchObject({
      name: 'Cold Brew',
      packLabel: 'Pack of 3',
      unitPrice: 60000,
      quantity: 2,
    })
  })

  it('applies the subscription discount for a subscription line', () => {
    const { lines } = priceCart(
      [line({ mode: 'subscription', frequencyLabel: '4 weeks' })],
      catalogue(),
      FREQ,
    )
    expect(lines[0]).toMatchObject({
      mode: 'subscription',
      unitPrice: 54000,
      compareAtUnitPrice: 60000,
      frequencyLabel: '4 weeks',
      discountPercent: 10,
    })
  })

  it('ignores anything extra the browser sends, such as a price', () => {
    const tampered = { ...line(), unitPrice: 1, price: 1, name: 'Free coffee' } as StoredLine
    const { lines } = priceCart([tampered], catalogue(), FREQ)
    expect(lines[0]).toMatchObject({ name: 'Cold Brew', unitPrice: 60000 })
  })
})

describe('priceCart: lines that cannot be sold are removed with a reason', () => {
  it('drops an unknown pack', () => {
    const { lines, notices } = priceCart([line({ variantId: '999' })], catalogue(), FREQ)
    expect(lines).toEqual([])
    expect(notices).toEqual(['An item in your cart is no longer available and was removed.'])
  })

  it('drops a pack of a product that is not on sale', () => {
    const { lines } = priceCart([line()], catalogue({ status: 'coming-soon' }), FREQ)
    expect(lines).toEqual([])
  })

  it('drops a sold-out or paused pack and names it', () => {
    const view = catalogue({}, [variant(3, 3, { stock: 0 })])
    expect(priceCart([line()], view, FREQ).notices).toEqual([
      'Cold Brew, Pack of 3 is sold out and was removed.',
    ])
    const paused = catalogue({}, [variant(3, 3, { paused: true })])
    expect(priceCart([line()], paused, FREQ).lines).toEqual([])
  })

  it('drops a pack that has no price yet', () => {
    const view = catalogue({}, [variant(3, 3, { price: null })])
    const { lines, notices } = priceCart([line()], view, FREQ)
    expect(lines).toEqual([])
    expect(notices[0]).toMatch(/not for sale yet/)
  })

  it('keeps the good lines when others are removed', () => {
    const { lines } = priceCart(
      [line({ variantId: '999' }), line({ variantId: '1' })],
      catalogue(),
      FREQ,
    )
    expect(lines.map((l) => l.variantId)).toEqual(['1'])
  })
})

describe('priceCart: quantities', () => {
  it('caps a line at the per-line limit', () => {
    const { lines, notices } = priceCart([line({ quantity: 500 })], catalogue(), FREQ)
    expect(lines[0]!.quantity).toBe(MAX_LINE_QUANTITY)
    expect(notices[0]).toMatch(/most you can order .* is 10/)
  })

  it('caps a line at what is in stock', () => {
    const view = catalogue({}, [variant(3, 3, { stock: 4 })])
    const { lines, notices } = priceCart([line({ quantity: 9 })], view, FREQ)
    expect(lines[0]!.quantity).toBe(4)
    expect(lines[0]!.maxQuantity).toBe(4)
    expect(notices).toEqual(['Only 4 of Cold Brew, Pack of 3 are available.'])
  })

  it('merges duplicate lines before applying the limit', () => {
    const { lines } = priceCart([line({ quantity: 6 }), line({ quantity: 7 })], catalogue(), FREQ)
    expect(lines).toHaveLength(1)
    expect(lines[0]!.quantity).toBe(MAX_LINE_QUANTITY)
  })

  it('keeps different subscription intervals as separate lines', () => {
    const { lines } = priceCart(
      [
        line({ mode: 'subscription', frequencyLabel: '2 weeks' }),
        line({ mode: 'subscription', frequencyLabel: '4 weeks' }),
      ],
      catalogue(),
      FREQ,
    )
    expect(lines).toHaveLength(2)
  })
})

describe('priceCart: subscriptions', () => {
  it('turns a subscription into a one-time purchase when the product has no discount', () => {
    const { lines, notices } = priceCart(
      [line({ mode: 'subscription', frequencyLabel: '2 weeks' })],
      catalogue({ subscriptionDiscountPercent: null }),
      FREQ,
    )
    expect(lines[0]).toMatchObject({ mode: 'one-time', frequencyLabel: null })
    expect(notices[0]).toMatch(/cannot be subscribed to/)
  })

  it('falls back to the first interval when the stored one no longer exists', () => {
    const { lines } = priceCart(
      [line({ mode: 'subscription', frequencyLabel: '9 weeks' })],
      catalogue(),
      FREQ,
    )
    expect(lines[0]!.frequencyLabel).toBe('2 weeks')
  })

  it('forgets an interval on a one-time line', () => {
    const { lines } = priceCart([line({ frequencyLabel: '2 weeks' })], catalogue(), FREQ)
    expect(lines[0]!.frequencyLabel).toBeNull()
  })
})

describe('parseStoredCart', () => {
  const ok = { variantId: '3', mode: 'one-time', frequencyLabel: null, quantity: 2 }

  it('round-trips a cart', () => {
    expect(parseStoredCart(serializeCart([ok as StoredLine]))).toEqual([ok])
  })

  it('returns an empty cart for missing, broken or foreign data', () => {
    for (const text of [
      null,
      '',
      'not json',
      '[]',
      '{}',
      '{"v":2,"lines":[]}',
      '{"v":1}',
      '{"v":1,"lines":"x"}',
    ]) {
      expect(parseStoredCart(text)).toEqual([])
    }
  })

  it('drops only the bad lines', () => {
    const text = JSON.stringify({
      v: 1,
      lines: [
        ok,
        { ...ok, quantity: 0 },
        { ...ok, quantity: 1001 },
        { ...ok, quantity: 1.5 },
        { ...ok, mode: 'gift' },
        { variantId: 3 },
        null,
        'x',
        { ...ok, variantId: '4' },
      ],
    })
    expect(parseStoredCart(text).map((l) => l.variantId)).toEqual(['3', '4'])
  })

  it('keeps an over-limit quantity so the server can cap it and explain', () => {
    const text = JSON.stringify({ v: 1, lines: [{ ...ok, quantity: 11 }] })
    expect(parseStoredCart(text)[0]!.quantity).toBe(11)
  })

  it('reads at most the maximum number of lines', () => {
    const lines = Array.from({ length: MAX_CART_LINES + 20 }, (_, i) => ({
      ...ok,
      variantId: String(i + 1),
    }))
    expect(parseStoredCart(JSON.stringify({ v: 1, lines }))).toHaveLength(MAX_CART_LINES)
  })

  it('uses a versioned storage key', () => {
    expect(CART_STORAGE_KEY).toBe('zzz.cart.v1')
  })
})
