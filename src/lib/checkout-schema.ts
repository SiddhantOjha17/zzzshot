import { z } from 'zod'

import { MAX_CART_LINES } from './cart-storage'
import { INDIAN_STATES } from './india'

const text = (max: number) => z.string().trim().min(1).max(max)

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a 6-digit pincode.'),
  line1: text(120).describe('Flat, house no., building'),
  line2: text(120).describe('Area, street, sector'),
  landmark: z.string().trim().max(120).optional(),
  city: text(60),
  state: z.enum(INDIAN_STATES, { message: 'Choose your state.' }),
  type: z.enum(['home', 'work', 'other']).default('home'),
})
export type AddressInput = z.infer<typeof addressSchema>

export const gstSchema = z.object({
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN.'),
  businessName: z.string().trim().min(2, 'Enter the business name.').max(120),
})

export const storedLinesSchema = z
  .array(
    z.object({
      variantId: z.string().min(1).max(40),
      mode: z.enum(['one-time', 'subscription']),
      frequencyLabel: z.string().max(40).nullable(),
      quantity: z.number().int().min(1).max(1000),
    }),
  )
  .max(MAX_CART_LINES)

export const paymentMethodSchema = z.enum(['upi', 'card', 'netbanking', 'cod'])

export const placeOrderSchema = z.object({
  lines: storedLinesSchema.min(1, 'Your cart is empty.'),
  address: addressSchema,
  saveAddress: z.boolean().default(true),
  contactEmail: z.union([z.literal(''), z.email('Enter a valid email address.')]).optional(),
  gst: gstSchema.optional(),
  paymentMethod: paymentMethodSchema,
  discountCode: z.string().trim().max(32).optional(),
  /** One random value per checkout attempt, so a double click or retry never creates two orders. */
  idempotencyKey: z.string().min(8).max(64),
})
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>
