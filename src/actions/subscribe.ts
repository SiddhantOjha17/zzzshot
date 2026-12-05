'use server'

import config from '@payload-config'
import { getPayload } from 'payload'

import { subscribe } from '@/lib/subscribe'
import type { SubscribeResult } from '@/lib/subscribe'

export type SubscribeState = SubscribeResult | null

/** Form action for the newsletter and notify-me forms. */
export async function subscribeAction(
  _prev: SubscribeState,
  formData: FormData,
): Promise<SubscribeState> {
  const payload = await getPayload({ config })
  return subscribe(payload, {
    email: formData.get('email'),
    source: formData.get('source'),
    productId: formData.get('productId') ?? undefined,
    pincode: formData.get('pincode') ?? undefined,
    company: formData.get('company') ?? undefined,
  })
}
