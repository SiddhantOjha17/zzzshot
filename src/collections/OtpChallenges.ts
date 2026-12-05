import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

/**
 * One row per OTP we sent. Only a keyed hash of the code is stored, never the code itself.
 * Used to check codes, lock after too many wrong guesses, and rate-limit sending.
 * Old rows are harmless and can be cleared periodically.
 */
export const OtpChallenges: CollectionConfig = {
  slug: 'otp-challenges',
  admin: {
    useAsTitle: 'phone',
    defaultColumns: ['phone', 'attempts', 'expiresAt', 'consumedAt', 'createdAt'],
    group: 'Settings',
    description: 'Sign-in codes that were sent. For debugging and abuse checks only.',
  },
  access: { ...adminOnly, create: () => false, update: () => false },
  fields: [
    { name: 'phone', type: 'text', required: true, index: true },
    { name: 'codeHash', type: 'text', required: true, admin: { hidden: true } },
    {
      name: 'sentAt',
      type: 'date',
      required: true,
      index: true,
      admin: { description: 'When the code was sent. Rate limits count from this.' },
    },
    { name: 'expiresAt', type: 'date', required: true },
    { name: 'attempts', type: 'number', required: true, defaultValue: 0 },
    { name: 'consumedAt', type: 'date' },
    {
      name: 'ipHash',
      type: 'text',
      index: true,
      admin: { description: 'Keyed hash of the requester, for rate limits. Not the IP.' },
    },
  ],
}
