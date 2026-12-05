import { describe, expect, it } from 'vitest'

import { cartReducer, cartTotals, MAX_LINE_QUANTITY, shippingProgress } from '@/lib/cart'
import type { CartLine } from '@/lib/cart'

const line = (over: Partial<CartLine> = {}): CartLine => ({
  id: 'cb-3:one-time',
  variantId: 'cb-3',
  productSlug: 'cold-brew',
  name: 'Cold Brew',
  packLabel: 'Pack of 3',
  imageSrc: '/images/pack-3.jpg',
  imageAlt: 'Three bottles',
  quantity: 1,
  maxQuantity: 10,
  mode: 'one-time',
  unitPrice: 1000,
  compareAtUnitPrice: null,
  subscriptionUnitPrice: 800,
  canSubscribe: true,
  discountPercent: 20,
  frequencyLabel: null,
  ...over,
})

describe('cartReducer', () => {
  it('merges the same line instead of duplicating it', () => {
    const next = cartReducer([line()], { type: 'add', line: line({ quantity: 2 }) })
    expect(next).toHaveLength(1)
    expect(next[0]?.quantity).toBe(3)
  })

  it('keeps one-time and subscription purchases of a pack as separate lines', () => {
    const sub = line({
      id: 'cb-3:subscription:2 weeks',
      mode: 'subscription',
      frequencyLabel: '2 weeks',
    })
    expect(cartReducer([line()], { type: 'add', line: sub })).toHaveLength(2)
  })

  it('clamps quantity between 1 and the maximum', () => {
    const lines = [line()]
    expect(
      cartReducer(lines, { type: 'set-quantity', id: lines[0]!.id, quantity: 0 })[0]?.quantity,
    ).toBe(1)
    expect(
      cartReducer(lines, { type: 'set-quantity', id: lines[0]!.id, quantity: 99 })[0]?.quantity,
    ).toBe(MAX_LINE_QUANTITY)
  })

  it('removes a line', () => {
    expect(cartReducer([line()], { type: 'remove', id: 'cb-3:one-time' })).toEqual([])
  })

  it('switches a one-time line to a subscription at the subscription price', () => {
    const [switched] = cartReducer([line()], {
      type: 'switch-to-subscription',
      id: 'cb-3:one-time',
      frequencyLabel: 'Every X weeks',
    })
    expect(switched).toMatchObject({
      id: 'cb-3:subscription:Every X weeks',
      mode: 'subscription',
      unitPrice: 800,
      compareAtUnitPrice: 1000,
      frequencyLabel: 'Every X weeks',
    })
  })

  it('does not switch a line whose product has no subscription offer', () => {
    const lines = [line({ canSubscribe: false })]
    expect(
      cartReducer(lines, {
        type: 'switch-to-subscription',
        id: lines[0]!.id,
        frequencyLabel: '2 weeks',
      }),
    ).toEqual(lines)
  })

  it('merges into an existing subscription line when switching', () => {
    const existing = line({
      id: 'cb-3:subscription:Every X weeks',
      mode: 'subscription',
      quantity: 2,
      unitPrice: 800,
    })
    const next = cartReducer([line({ quantity: 1 }), existing], {
      type: 'switch-to-subscription',
      id: 'cb-3:one-time',
      frequencyLabel: 'Every X weeks',
    })
    expect(next).toHaveLength(1)
    expect(next[0]?.quantity).toBe(3)
  })
})

describe('cartTotals', () => {
  it('adds up priced lines and counts bottles', () => {
    const t = cartTotals([line({ quantity: 2 }), line({ id: 'x', unitPrice: 500, quantity: 1 })])
    expect(t).toMatchObject({ count: 3, subtotal: 2500, hasSubscription: false })
  })

  it('has no subtotal while any price is unknown', () => {
    expect(cartTotals([line(), line({ id: 'x', unitPrice: null })]).subtotal).toBeNull()
  })

  it('sums subscription savings only', () => {
    const sub = line({
      id: 's',
      mode: 'subscription',
      unitPrice: 800,
      compareAtUnitPrice: 1000,
      quantity: 2,
    })
    const t = cartTotals([line(), sub])
    expect(t.savings).toBe(400)
    expect(t.hasSubscription).toBe(true)
  })
})

describe('shippingProgress', () => {
  it('is zero when the threshold or subtotal is not known', () => {
    expect(shippingProgress(null, 50000)).toBe(0)
    expect(shippingProgress(20000, null)).toBe(0)
  })

  it('is a percentage capped at 100', () => {
    expect(shippingProgress(25000, 50000)).toBe(50)
    expect(shippingProgress(90000, 50000)).toBe(100)
  })
})
