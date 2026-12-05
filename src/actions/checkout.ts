'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { getCustomerId } from '@/lib/auth'
import { buildQuote, placeOrder } from '@/lib/checkout'
import type { PlaceOrderResult } from '@/lib/checkout'
import { paymentMethodSchema, placeOrderSchema, storedLinesSchema } from '@/lib/checkout-schema'
import type { PincodeRule, Quote } from '@/lib/quote'

const quoteInput = z.object({
  lines: storedLinesSchema,
  pincode: z
    .string()
    .regex(/^[1-9][0-9]{5}$/)
    .nullable(),
  paymentMethod: paymentMethodSchema.nullable(),
  discountCode: z.string().trim().max(32).nullable(),
})

export type QuoteResult = { quote: Quote; notices: string[]; pincode: PincodeRule | null }

/** What this cart costs, with delivery, discount and fees. Works before sign-in. */
export async function quoteAction(raw: unknown): Promise<QuoteResult | { error: string }> {
  const parsed = quoteInput.safeParse(raw)
  if (!parsed.success) return { error: 'We could not read your order.' }
  const payload = await getPayload({ config })
  const { quote, notices, pincode } = await buildQuote(payload, {
    ...parsed.data,
    discountCode: parsed.data.discountCode || null,
    customerId: await getCustomerId(),
  })
  return { quote, notices, pincode }
}

export type PlaceOrderActionResult =
  PlaceOrderResult | { ok: false; code: 'auth' | 'invalid'; message: string; field?: string }

/** Place the order. The signed-in shopper comes from the cookie, never from the form. */
export async function placeOrderAction(raw: unknown): Promise<PlaceOrderActionResult> {
  const customerId = await getCustomerId()
  if (customerId === null)
    return { ok: false, code: 'auth', message: 'Please verify your mobile number first.' }
  const parsed = placeOrderSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return {
      ok: false,
      code: 'invalid',
      message: issue?.message ?? 'Please check your details.',
      field: issue?.path.join('.'),
    }
  }
  const payload = await getPayload({ config })
  return placeOrder(payload, customerId, parsed.data)
}
