import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'

export const OTP = {
  codeLength: 6,
  ttlMs: 5 * 60_000,
  maxAttempts: 5,
  resendCooldownMs: 30_000,
  perPhonePerHour: 5,
  perIpPerHour: 20,
} as const

/** Delivers a code to a phone. Real providers (MSG91, Firebase...) implement this. */
export type OtpSender = { send(phone: string, code: string): Promise<void> }

export const generateCode = (
  random: () => number = () => randomInt(0, 10 ** OTP.codeLength),
): string => String(random()).padStart(OTP.codeLength, '0')

/** A keyed hash, so a leaked table cannot be turned back into codes without the server secret. */
export const hashCode = (code: string, phone: string, secret: string): string =>
  createHmac('sha256', secret).update(`otp:${phone}:${code}`).digest('hex')

export function codesMatch(a: string, b: string): boolean {
  const [x, y] = [Buffer.from(a), Buffer.from(b)]
  return x.length === y.length && timingSafeEqual(x, y)
}

/** A keyed hash of the requester's address, so we can rate-limit without storing IPs. */
export const hashIp = (ip: string, secret: string): string =>
  createHmac('sha256', secret).update(`ip:${ip}`).digest('hex')

export type SendResult =
  | { ok: true; expiresInSeconds: number; resendInSeconds: number }
  | { ok: false; reason: 'wait'; retryAfterSeconds: number }
  | { ok: false; reason: 'too-many'; retryAfterSeconds: number }
  | { ok: false; reason: 'unavailable' }

const HOUR_MS = 3_600_000

export async function sendOtp(
  payload: Payload,
  args: {
    phone: string
    ipHash: string | null
    sender: OtpSender | null
    secret: string
    /** Test/dev only: use this code instead of a random one. */
    fixedCode?: string
    now?: Date
  },
): Promise<SendResult> {
  const { phone, ipHash, sender, secret } = args
  const now = args.now ?? new Date()
  if (!sender) return { ok: false, reason: 'unavailable' }

  const recent = await payload.find({
    collection: 'otp-challenges',
    where: {
      phone: { equals: phone },
      sentAt: { greater_than: new Date(now.getTime() - HOUR_MS).toISOString() },
    },
    sort: '-sentAt',
    limit: OTP.perPhonePerHour,
    depth: 0,
  })
  const newest = recent.docs[0]
  if (newest) {
    const waitMs = new Date(newest.sentAt).getTime() + OTP.resendCooldownMs - now.getTime()
    if (waitMs > 0)
      return { ok: false, reason: 'wait', retryAfterSeconds: Math.ceil(waitMs / 1000) }
  }
  if (recent.totalDocs >= OTP.perPhonePerHour) {
    const oldest = recent.docs[recent.docs.length - 1]!
    const retry = new Date(oldest.sentAt).getTime() + HOUR_MS - now.getTime()
    return {
      ok: false,
      reason: 'too-many',
      retryAfterSeconds: Math.max(1, Math.ceil(retry / 1000)),
    }
  }
  if (ipHash) {
    const fromIp = await payload.count({
      collection: 'otp-challenges',
      where: {
        ipHash: { equals: ipHash },
        sentAt: { greater_than: new Date(now.getTime() - HOUR_MS).toISOString() },
      },
    })
    if (fromIp.totalDocs >= OTP.perIpPerHour)
      return { ok: false, reason: 'too-many', retryAfterSeconds: 600 }
  }

  const code = args.fixedCode ?? generateCode()
  // Only the newest code works: retire any earlier ones.
  const earlier = await payload.find({
    collection: 'otp-challenges',
    where: { phone: { equals: phone }, consumedAt: { exists: false } },
    limit: 20,
    depth: 0,
  })
  for (const old of earlier.docs) {
    await payload.update({
      collection: 'otp-challenges',
      id: old.id,
      data: { consumedAt: now.toISOString() },
      overrideAccess: true,
    })
  }
  const challenge = await payload.create({
    collection: 'otp-challenges',
    data: {
      phone,
      codeHash: hashCode(code, phone, secret),
      sentAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + OTP.ttlMs).toISOString(),
      attempts: 0,
      ipHash,
    },
  })
  try {
    await sender.send(phone, code)
  } catch (error) {
    console.error('OTP delivery failed', error)
    await payload.delete({ collection: 'otp-challenges', id: challenge.id })
    return { ok: false, reason: 'unavailable' }
  }
  return {
    ok: true,
    expiresInSeconds: OTP.ttlMs / 1000,
    resendInSeconds: OTP.resendCooldownMs / 1000,
  }
}

export type VerifyResult =
  | { ok: true; customerId: number }
  | { ok: false; reason: 'no-code' | 'expired' | 'locked' }
  | { ok: false; reason: 'wrong'; attemptsLeft: number }

export async function verifyOtp(
  payload: Payload,
  args: { phone: string; code: string; secret: string; now?: Date },
): Promise<VerifyResult> {
  const { phone, code, secret } = args
  const now = args.now ?? new Date()

  const found = await payload.find({
    collection: 'otp-challenges',
    where: { phone: { equals: phone }, consumedAt: { exists: false } },
    sort: '-sentAt',
    limit: 1,
    depth: 0,
  })
  const challenge = found.docs[0]
  if (!challenge) return { ok: false, reason: 'no-code' }
  if (new Date(challenge.expiresAt).getTime() <= now.getTime())
    return { ok: false, reason: 'expired' }
  if (challenge.attempts >= OTP.maxAttempts) return { ok: false, reason: 'locked' }

  // Count the try before checking it, so a guess is never free.
  const attempts = challenge.attempts + 1
  await payload.update({ collection: 'otp-challenges', id: challenge.id, data: { attempts } })

  if (!/^\d{6}$/.test(code) || !codesMatch(hashCode(code, phone, secret), challenge.codeHash)) {
    return { ok: false, reason: 'wrong', attemptsLeft: Math.max(0, OTP.maxAttempts - attempts) }
  }

  await payload.update({
    collection: 'otp-challenges',
    id: challenge.id,
    data: { consumedAt: now.toISOString() },
  })

  const existing = await payload.find({
    collection: 'customers',
    where: { phone: { equals: phone } },
    limit: 1,
    depth: 0,
  })
  const customer =
    existing.docs[0] ??
    (await payload.create({ collection: 'customers', data: { phone } as never }))
  await payload.update({
    collection: 'customers',
    id: customer.id,
    data: { lastLoginAt: now.toISOString() },
  })
  return { ok: true, customerId: customer.id }
}
