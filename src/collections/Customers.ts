import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

/**
 * Storefront shoppers. They sign in with a phone OTP, never a password, and are a separate
 * collection from admin `users` so a customer can never reach /admin. Sign-in is our own signed
 * cookie (src/lib/session.ts), not Payload auth, so it never shares a cookie with an admin login.
 */
export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    useAsTitle: 'phone',
    defaultColumns: ['phone', 'name', 'contactEmail', 'createdAt'],
    group: 'Sales',
  },
  access: adminOnly,
  fields: [
    {
      name: 'phone',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Indian mobile, 10 digits without +91.' },
      validate: (v: string | null | undefined) =>
        (!!v && /^[6-9][0-9]{9}$/.test(v)) || 'A 10-digit mobile number.',
    },
    { name: 'name', type: 'text' },
    {
      name: 'contactEmail',
      label: 'Email',
      type: 'email',
      admin: { description: 'Optional, for invoices.' },
    },
    { name: 'lastLoginAt', label: 'Last sign-in', type: 'date', admin: { readOnly: true } },
  ],
}
