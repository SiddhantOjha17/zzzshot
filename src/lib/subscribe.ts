import type { Payload } from 'payload'
import { z } from 'zod'

export const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  source: z.enum(['newsletter', 'notify', 'area']),
  productId: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .transform((v) => (v ? Number(v) : undefined)),
  pincode: z
    .string()
    .regex(/^[1-9][0-9]{5}$/)
    .optional(),
  // Honeypot: real people never see or fill this field; bots usually do.
  company: z.string().optional(),
})

export type SubscribeResult = { status: 'ok' | 'error'; message: string }

export const SUBSCRIBE_MESSAGES = {
  newsletter: 'You are on the list.',
  notify: 'Thanks. We will email you the day it is out.',
  area: 'Thanks. We will email you when we deliver to your area.',
  invalid: 'Enter a valid email address.',
  failed: 'Something went wrong. Please try again.',
} as const

/**
 * Store a newsletter sign-up or a "notify me" request. Signing up twice is not an error
 * (and does not reveal whether an address is already on the list).
 */
export async function subscribe(payload: Payload, raw: unknown): Promise<SubscribeResult> {
  const parsed = subscribeSchema.safeParse(raw)
  if (!parsed.success) return { status: 'error', message: SUBSCRIBE_MESSAGES.invalid }
  const { email, source, productId, pincode, company } = parsed.data
  const success = { status: 'ok', message: SUBSCRIBE_MESSAGES[source] } as const

  if (company) return success // a bot: pretend it worked, store nothing
  if (source === 'notify' && productId === undefined)
    return { status: 'error', message: SUBSCRIBE_MESSAGES.failed }

  try {
    await payload.create({
      collection: 'subscribers',
      data: {
        email,
        source,
        ...(source === 'notify' ? { product: productId } : {}),
        ...(source === 'area' ? { pincode } : {}),
      },
    })
    return success
  } catch (error) {
    // The only validation that can fail here is the unique key: already signed up.
    if ((error as { name?: string }).name === 'ValidationError') return success
    console.error('subscribe failed', error)
    return { status: 'error', message: SUBSCRIBE_MESSAGES.failed }
  }
}
