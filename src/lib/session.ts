import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * The shopper's login: a signed cookie value, not a password. Format: `<customerId>.<expiresAtSeconds>.<signature>`.
 * Customers use their own cookie (not Payload's `payload-token`) so signing in as a shopper in the same
 * browser never signs an admin out.
 */
export const SESSION_COOKIE = 'zzz_session'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30

const sign = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(`zzz-session:${payload}`).digest('base64url')

export function signSession(
  customerId: number | string,
  secret: string,
  nowMs = Date.now(),
): string {
  const expires = Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS
  const payload = `${customerId}.${expires}`
  return `${payload}.${sign(payload, secret)}`
}

/** The customer id if the token is genuine and unexpired, otherwise null. */
export function verifySession(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): string | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [id, expires, signature] = parts as [string, string, string]
  if (!/^\d+$/.test(id) || !/^\d+$/.test(expires)) return null
  const expected = Buffer.from(sign(`${id}.${expires}`, secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (Number(expires) * 1000 <= nowMs) return null
  return id
}
