import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'
import { rupees } from '@/fields/rupees'

export const DiscountCodes: CollectionConfig = {
  slug: 'discount-codes',
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['code', 'kind', 'active', 'usedCount', 'endsAt'],
    group: 'Sales',
  },
  // Codes are never public: checking one happens on the server.
  access: adminOnly,
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && typeof data.code === 'string') data.code = data.code.trim().toUpperCase()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'Customers type this. Saved in capitals.' },
      validate: (v: string | null | undefined) =>
        !v || /^[A-Za-z0-9_-]{3,32}$/.test(v.trim()) || '3 to 32 letters, numbers, - or _.',
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'percent',
      options: [
        { label: 'Percent off', value: 'percent' },
        { label: 'Fixed amount off', value: 'fixed' },
      ],
    },
    {
      name: 'percentOff',
      label: 'Percent off',
      type: 'number',
      min: 1,
      max: 100,
      admin: { condition: (d) => d?.kind === 'percent' },
    },
    {
      ...rupees('amountOff', { label: 'Amount off (₹)', description: 'Rupees off the order.' }),
      admin: {
        condition: (d) => d?.kind === 'fixed',
        description: 'Rupees off the order.',
        step: 0.01,
      },
    },
    rupees('minimumOrderValue', {
      description: 'Order must be at least this many rupees. Empty for no minimum.',
    }),
    {
      name: 'startsAt',
      label: 'Starts',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'endsAt',
      label: 'Ends',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'maxUses',
      label: 'Maximum uses',
      type: 'number',
      min: 1,
      admin: { description: 'Total uses allowed across all customers. Empty for unlimited.' },
    },
    {
      name: 'firstOrderOnly',
      label: 'First order only',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Only customers with no earlier order can use it.' },
    },
    {
      name: 'usedCount',
      label: 'Times used',
      type: 'number',
      defaultValue: 0,
      admin: { readOnly: true, description: 'Counted by checkout. Not editable.' },
    },
    {
      name: 'note',
      type: 'textarea',
      admin: { description: 'Internal note, e.g. which campaign it belongs to.' },
    },
  ],
}
