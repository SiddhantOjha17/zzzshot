import { describe, expect, it } from 'vitest'

import { paiseToRupees, rupeesToPaise } from '@/lib/money'
import { generateOrderNumber } from '@/lib/orders'
import { parsePincodeCsv } from '@/lib/pincode-csv'
import { slugify } from '@/lib/slug'

describe('slugify', () => {
  it('makes URL-safe slugs', () => {
    expect(slugify('Cold Brew Lite')).toBe('cold-brew-lite')
    expect(slugify('  Returns & Refunds! ')).toBe('returns-and-refunds')
    expect(slugify('Café  au lait')).toBe('cafe-au-lait')
  })
})

describe('rupees and paise', () => {
  it('converts without float drift', () => {
    expect(rupeesToPaise(499.5)).toBe(49950)
    expect(rupeesToPaise(0.29)).toBe(29)
    expect(rupeesToPaise(1.15)).toBe(115)
    expect(rupeesToPaise('199')).toBe(19900)
    expect(paiseToRupees(49950)).toBe(499.5)
  })
  it('keeps "not set" as null', () => {
    expect(rupeesToPaise(null)).toBeNull()
    expect(rupeesToPaise(undefined)).toBeNull()
    expect(rupeesToPaise('')).toBeNull()
    expect(rupeesToPaise(NaN)).toBeNull()
    expect(paiseToRupees(null)).toBeNull()
  })
  it('treats zero as a real price', () => {
    expect(rupeesToPaise(0)).toBe(0)
  })
})

describe('generateOrderNumber', () => {
  it('has the ZZZ- prefix and five unambiguous characters', () => {
    for (let i = 0; i < 200; i++) expect(generateOrderNumber()).toMatch(/^ZZZ-[A-HJ-NP-Z2-9]{5}$/)
  })
  it('is deterministic given a random source', () => {
    expect(generateOrderNumber(() => 0)).toBe('ZZZ-AAAAA')
  })
})

describe('parsePincodeCsv', () => {
  it('reads rows, defaulting serviceable and COD to yes', () => {
    const { rows, errors } = parsePincodeCsv(
      'pincode,city,state,serviceable,codAvailable,minDays,maxDays\n400001,Mumbai,Maharashtra,,no,1,3\n',
    )
    expect(errors).toEqual([])
    expect(rows).toEqual([
      {
        pincode: '400001',
        city: 'Mumbai',
        state: 'Maharashtra',
        serviceable: true,
        codAvailable: false,
        minDays: 1,
        maxDays: 3,
      },
    ])
  })
  it('accepts a pincode-only file, a BOM and quoted commas', () => {
    const { rows, errors } = parsePincodeCsv('﻿pincode,city\n400001,"Navi Mumbai, East"\n400002,\n')
    expect(errors).toEqual([])
    expect(rows.map((r) => r.city)).toEqual(['Navi Mumbai, East', undefined])
  })
  it('reports every bad line with its line number and imports nothing', () => {
    const { errors } = parsePincodeCsv('pincode,serviceable\n12345,yes\n400001,maybe\n400001,yes\n')
    expect(errors.map((e) => e.line)).toEqual([2, 3, 4])
  })
  it('needs a pincode column and a non-empty file', () => {
    expect(parsePincodeCsv('city\nx').errors).toHaveLength(1)
    expect(parsePincodeCsv('').errors).toHaveLength(1)
  })
})
