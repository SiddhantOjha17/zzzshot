import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload } from 'payload'

import { env } from '@/env'
import { hashIp } from './otp'
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from './session'

/** The signed-in shopper's id, or null. Server only. */
export async function getCustomerId(): Promise<number | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const id = verifySession(token, env.PAYLOAD_SECRET)
  return id === null ? null : Number(id)
}

/** The signed-in shopper's record, or null (also null if the customer was deleted). */
export async function getCustomer() {
  const id = await getCustomerId()
  if (id === null) return null
  const payload = await getPayload({ config })
  try {
    return await payload.findByID({ collection: 'customers', id, depth: 0 })
  } catch {
    return null
  }
}

export async function startSession(customerId: number): Promise<void> {
  ;(await cookies()).set(SESSION_COOKIE, signSession(customerId, env.PAYLOAD_SECRET), {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NEXT_PUBLIC_SITE_URL.startsWith('https://'),
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export async function endSession(): Promise<void> {
  ;(await cookies()).delete(SESSION_COOKIE)
}

/** A keyed hash of the caller's address, for rate limits. null if the host does not pass one on. */
export async function requesterHash(): Promise<string | null> {
  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? h.get('x-real-ip')
  return ip ? hashIp(ip, env.PAYLOAD_SECRET) : null
}
