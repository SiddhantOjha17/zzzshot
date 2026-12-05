import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

export const Subscriptions: CollectionConfig = {
  slug: 'subscriptions',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['customer', 'variant', 'status', 'nextDeliveryDate'],
    group: 'Sales',
  },
  access: adminOnly,
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    { name: 'variant', type: 'relationship', relationTo: 'variants', required: true },
    { name: 'address', type: 'relationship', relationTo: 'addresses', required: true },
    { name: 'quantity', type: 'number', required: true, defaultValue: 1, min: 1 },
    {
      type: 'row',
      fields: [
        { name: 'frequencyLabel', label: 'Delivery frequency', type: 'text', required: true },
        {
          name: 'intervalDays',
          label: 'Interval (days)',
          type: 'number',
          min: 1,
          admin: { description: 'Days between deliveries.' },
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      index: true,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Paused', value: 'paused' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
    { name: 'nextDeliveryDate', label: 'Next delivery', type: 'date', index: true },
    {
      name: 'skipNext',
      label: 'Skip next delivery',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'The next delivery is skipped, then this clears.' },
    },
    { name: 'pausedUntil', label: 'Paused until', type: 'date' },
    {
      name: 'razorpaySubscriptionId',
      label: 'Razorpay subscription ID',
      type: 'text',
      index: true,
    },
  ],
}
