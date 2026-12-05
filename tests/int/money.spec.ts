import { describe, expect, it } from 'vitest'

import { formatINR } from '@/lib/money'

describe('formatINR', () => {
  it('shows the design placeholder when no price is set', () => {
    expect(formatINR(null)).toBe('₹XXX')
    expect(formatINR(undefined)).toBe('₹XXX')
  })

  it('formats whole rupees without decimals, using Indian grouping', () => {
    expect(formatINR(49900)).toBe('₹499')
    expect(formatINR(123456700)).toBe('₹12,34,567')
  })

  it('keeps paise when the price is not whole', () => {
    expect(formatINR(49950)).toBe('₹499.50')
  })

  it('formats zero as a real price, not a placeholder', () => {
    expect(formatINR(0)).toBe('₹0')
  })
})
