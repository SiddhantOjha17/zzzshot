import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'

export const Pincodes: CollectionConfig = {
  slug: 'pincodes',
  admin: {
    useAsTitle: 'pincode',
    defaultColumns: ['pincode', 'city', 'state', 'serviceable', 'codAvailable'],
    group: 'Settings',
    description: 'Delivery coverage. Bulk-import with: pnpm db:import-pincodes <file.csv>',
  },
  // Checked on the server; the list is not published through the API.
  access: adminOnly,
  fields: [
    {
      name: 'pincode',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: (v: string | null | undefined) =>
        (!!v && /^[1-9][0-9]{5}$/.test(v)) || 'A 6-digit Indian pincode.',
    },
    { name: 'city', type: 'text' },
    { name: 'state', type: 'text' },
    {
      name: 'serviceable',
      label: 'Delivery available',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Untick to stop delivering here.' },
    },
    {
      name: 'codAvailable',
      label: 'Cash on delivery available',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'minDays',
          label: 'Earliest delivery (days)',
          type: 'number',
          min: 0,
          admin: { description: 'Earliest delivery, in days.' },
        },
        {
          name: 'maxDays',
          label: 'Latest delivery (days)',
          type: 'number',
          min: 0,
          admin: { description: 'Latest delivery, in days.' },
        },
      ],
    },
  ],
}
