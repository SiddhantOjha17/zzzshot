import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

/** Newsletter sign-ups and "notify me when it is out" requests. */
export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'source', 'product', 'createdAt'],
    group: 'Marketing',
  },
  access: adminOnly,
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && typeof data.email === 'string') {
          data.email = data.email.trim().toLowerCase()
          // One row per person per purpose. A plain composite unique index would not work:
          // Postgres treats NULL product ids as distinct, so newsletter rows would duplicate.
          const product =
            typeof data.product === 'object' && data.product ? data.product.id : data.product
          data.dedupeKey = [
            data.email,
            data.source ?? 'newsletter',
            product ?? '',
            data.pincode ?? '',
          ].join('|')
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'email', type: 'email', required: true, index: true },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'newsletter',
      options: [
        { label: 'Newsletter', value: 'newsletter' },
        { label: 'Notify me', value: 'notify' },
        { label: 'Area request', value: 'area' },
      ],
    },
    {
      name: 'product',
      type: 'relationship',
      relationTo: 'products',
      admin: {
        description: 'For notify-me requests: the product they are waiting for.',
        condition: (d) => d?.source === 'notify',
      },
    },
    {
      name: 'pincode',
      type: 'text',
      admin: {
        description: 'For area requests: the pincode they want us to deliver to.',
        condition: (d) => d?.source === 'area',
      },
    },
    { name: 'unsubscribed', type: 'checkbox', defaultValue: false },
    {
      name: 'dedupeKey',
      label: 'Sign-up key',
      type: 'text',
      unique: true,
      index: true,
      admin: { hidden: true, readOnly: true },
    },
  ],
}
