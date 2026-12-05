import type { CollectionConfig } from 'payload'

import { adminOnly, anyone } from '@/access'
import { invalidate } from '@/fields/revalidate'
import { slugify } from '@/lib/slug'

/** Shipping, Returns and refunds, Terms, Privacy, Grievance officer: one plain template. */
export const LegalPages: CollectionConfig = {
  slug: 'legal-pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'lastUpdated'],
    group: 'Content',
  },
  versions: { maxPerDoc: 25 },
  access: { ...adminOnly, read: anyone },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.title === 'string') data.slug = slugify(data.title)
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        // "Last updated" moves whenever the text changes, unless an admin set it by hand.
        const textChanged = JSON.stringify(data.body) !== JSON.stringify(originalDoc?.body)
        if (data.lastUpdated === originalDoc?.lastUpdated && textChanged)
          data.lastUpdated = new Date().toISOString()
        if (!data.lastUpdated) data.lastUpdated = new Date().toISOString()
        return data
      },
    ],
    afterChange: [({ doc }) => (invalidate('legal-pages'), doc)],
    afterDelete: [({ doc }) => (invalidate('legal-pages'), doc)],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description:
          'The web address: /<slug>, e.g. shipping, returns, terms, privacy, grievance-officer.',
      },
      validate: (v: string | null | undefined) =>
        (!!v && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)) ||
        'Use lower-case letters, numbers and hyphens.',
    },
    { name: 'body', type: 'richText', required: true },
    {
      name: 'lastUpdated',
      label: 'Last updated',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayOnly' },
        description: 'Moves automatically when the text changes.',
      },
    },
    { name: 'metaDescription', label: 'Meta description', type: 'textarea', maxLength: 160 },
  ],
}
