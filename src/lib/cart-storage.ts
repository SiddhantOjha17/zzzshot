import { z } from 'zod'

import type { StoredLine } from './cart'

export const CART_STORAGE_KEY = 'zzz.cart.v1'
export const MAX_CART_LINES = 50

const storedLine = z.object({
  variantId: z.string().min(1).max(40),
  mode: z.enum(['one-time', 'subscription']),
  frequencyLabel: z.string().max(40).nullable(),
  // Not capped here: the server caps it and tells the shopper why. Absurd values are dropped.
  quantity: z.number().int().min(1).max(1000),
})

/**
 * Read the cart back from localStorage text. Anything unreadable or tampered with is
 * ignored line by line, so a bad entry never breaks the shop or loses the good ones.
 */
export function parseStoredCart(text: string | null): StoredLine[] {
  if (!text) return []
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return []
  }
  if (typeof data !== 'object' || data === null || (data as { v?: unknown }).v !== 1) return []
  const raw = (data as { lines?: unknown }).lines
  if (!Array.isArray(raw)) return []
  const lines: StoredLine[] = []
  for (const item of raw.slice(0, MAX_CART_LINES)) {
    const parsed = storedLine.safeParse(item)
    if (parsed.success) lines.push(parsed.data)
  }
  return lines
}

export function serializeCart(lines: StoredLine[]): string {
  return JSON.stringify({ v: 1, lines })
}
