'use server'

import config from '@payload-config'
import { getPayload } from 'payload'

import { env } from '@/env'
import { endSession, getCustomer, requesterHash, startSession } from '@/lib/auth'
import { sendOtp, verifyOtp } from '@/lib/otp'
import { fixedDevCode, getOtpSender } from '@/lib/otp-sender'
import { normalizePhone } from '@/lib/phone'

export type SendCodeResult = { ok: true; resendInSeconds: number } | { ok: false; message: string }
export type VerifyCodeResult = { ok: true } | { ok: false; message: string }

const minutes = (s: number) => Math.max(1, Math.ceil(s / 60))

export async function sendCodeAction(phoneInput: string): Promise<SendCodeResult> {
  const phone = normalizePhone(phoneInput)
  if (!phone) return { ok: false, message: 'Enter a 10-digit mobile number.' }

  const payload = await getPayload({ config })
  const result = await sendOtp(payload, {
    phone,
    // The fixed-code test mode only exists on localhost, where every request comes from one address.
    ipHash: fixedDevCode(env) ? null : await requesterHash(),
    sender: getOtpSender(env),
    secret: env.PAYLOAD_SECRET,
    fixedCode: fixedDevCode(env),
  })
  if (result.ok) return { ok: true, resendInSeconds: result.resendInSeconds }
  switch (result.reason) {
    case 'wait':
      return {
        ok: false,
        message: `Please wait ${result.retryAfterSeconds} seconds before asking for another code.`,
      }
    case 'too-many':
      return {
        ok: false,
        message: `Too many codes requested. Try again in ${minutes(result.retryAfterSeconds)} minutes.`,
      }
    case 'unavailable':
      return { ok: false, message: 'We cannot send codes right now. Please try again shortly.' }
  }
}

export async function verifyCodeAction(
  phoneInput: string,
  code: string,
): Promise<VerifyCodeResult> {
  const phone = normalizePhone(phoneInput)
  if (!phone) return { ok: false, message: 'Enter a 10-digit mobile number.' }
  const payload = await getPayload({ config })
  const result = await verifyOtp(payload, { phone, code: code.trim(), secret: env.PAYLOAD_SECRET })
  if (result.ok) {
    await startSession(result.customerId)
    return { ok: true }
  }
  switch (result.reason) {
    case 'wrong':
      return {
        ok: false,
        message: `That code is not right. ${result.attemptsLeft} ${result.attemptsLeft === 1 ? 'try' : 'tries'} left.`,
      }
    case 'locked':
      return { ok: false, message: 'Too many wrong tries. Ask for a new code.' }
    case 'expired':
      return { ok: false, message: 'That code has expired. Ask for a new one.' }
    case 'no-code':
      return { ok: false, message: 'Ask for a code first.' }
  }
}

export async function signOutAction(): Promise<void> {
  await endSession()
}

export type SessionInfo =
  | { signedIn: false }
  | {
      signedIn: true
      phone: string
      name: string | null
      email: string | null
      addresses: {
        id: string
        fullName: string
        line1: string
        line2: string
        landmark: string | null
        city: string
        state: string
        pincode: string
        type: 'home' | 'work' | 'other'
        isDefault: boolean
      }[]
    }

/** Who is signed in, and their saved addresses. */
export async function sessionAction(): Promise<SessionInfo> {
  const customer = await getCustomer()
  if (!customer) return { signedIn: false }
  const payload = await getPayload({ config })
  const addresses = await payload.find({
    collection: 'addresses',
    where: { customer: { equals: customer.id } },
    sort: '-isDefault',
    limit: 10,
    depth: 0,
  })
  return {
    signedIn: true,
    phone: customer.phone,
    name: customer.name ?? null,
    email: customer.contactEmail ?? null,
    addresses: addresses.docs.map((a) => ({
      id: String(a.id),
      fullName: a.fullName,
      line1: a.line1,
      line2: a.line2,
      landmark: a.landmark ?? null,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      type: a.type ?? 'home',
      isDefault: a.isDefault === true,
    })),
  }
}
