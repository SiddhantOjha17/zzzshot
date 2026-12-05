import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

export const Addresses: CollectionConfig = {
  slug: 'addresses',
  admin: {
    useAsTitle: 'line1',
    defaultColumns: ['fullName', 'pincode', 'city', 'customer', 'isDefault'],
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
    { name: 'fullName', label: 'Full name', type: 'text', required: true },
    {
      name: 'line1',
      label: 'Flat, house no., building',
      type: 'text',
      required: true,
    },
    {
      name: 'line2',
      label: 'Area, street, sector',
      type: 'text',
      required: true,
    },
    { name: 'landmark', type: 'text' },
    { name: 'city', type: 'text', required: true },
    { name: 'state', type: 'text', required: true },
    {
      name: 'pincode',
      type: 'text',
      required: true,
      validate: (v: string | null | undefined) =>
        (!!v && /^[1-9][0-9]{5}$/.test(v)) || 'A 6-digit pincode.',
    },
    {
      name: 'type',
      type: 'select',
      defaultValue: 'home',
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Work', value: 'work' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'isDefault', label: 'Default address', type: 'checkbox', defaultValue: false },
    {
      type: 'row',
      fields: [
        { name: 'gstin', label: 'GSTIN', type: 'text', maxLength: 15 },
        { name: 'businessName', label: 'Business name', type: 'text' },
      ],
    },
  ],
}
