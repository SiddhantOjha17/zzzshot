'use server'

import { z } from 'zod'

import { MAX_CART_LINES } from '@/lib/cart-storage'
import { priceCart } from '@/lib/cart-pricing'
import type { PricedCart } from '@/lib/cart-pricing'
import { getProducts } from '@/lib/catalogue'
import { getSiteSettings } from '@/lib/site-settings'

const input = z
  .array(
    z.object({
      variantId: z.string().min(1).max(40),
      mode: z.enum(['one-time', 'subscription']),
      frequencyLabel: z.string().max(40).nullable(),
      quantity: z.number().int().min(1).max(1000),
    }),
  )
  .max(MAX_CART_LINES)

/**
 * Price a cart on the server. The browser only sends pack ids, how each is bought and
 * quantities; everything else comes back from the catalogue.
 */
export async function priceCartAction(lines: unknown): Promise<PricedCart> {
  const parsed = input.safeParse(lines)
  if (!parsed.success)
    return { lines: [], notices: ['We could not read your cart, so it was emptied.'] }
  const [products, settings] = await Promise.all([getProducts(), getSiteSettings()])
  return priceCart(
    parsed.data,
    products,
    settings.frequencies.map((f) => f.label),
  )
}
