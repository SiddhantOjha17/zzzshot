import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

/**
 * Storefront shoppers. They sign in with a phone OTP (wired in the checkout step), never
 * a password, and are a separate collection from admin `users` so a customer can never
 * reach /admin. The built-in email/password strategy is switched off.
 */
export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    useAsTitle: 'phone',
    defaultColumns: ['phone', 'name', 'contactEmail', 'createdAt'],
    group: 'Sales',
  },
  auth: { disableLocalStrategy: true, tokenExpiration: 60 * 60 * 24 * 30 },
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
