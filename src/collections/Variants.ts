import type { CollectionConfig } from 'payload'

import { adminOnly, anyone, isAdminField } from '@/access'
import { rupees } from '@/fields/rupees'
import { invalidate } from '@/fields/revalidate'

/**
 * A pack you can buy: 1 bottle, pack of 3, pack of 6, ... Pack sizes are admin-driven.
 * Stock is a count that checkout reduces atomically, plus a manual pause switch.
 */
export const Variants: CollectionConfig = {
  slug: 'variants',
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'product', 'price', 'stock', 'paused'],
    group: 'Catalogue',
    description: 'Pack sizes, prices and stock for each product.',
  },
  access: { ...adminOnly, read: anyone },
  hooks: {
    afterChange: [({ doc }) => (invalidate('products'), doc)],
    afterDelete: [({ doc }) => (invalidate('products'), doc)],
  },
  fields: [
    { name: 'product', type: 'relationship', relationTo: 'products', required: true, index: true },
    {
      name: 'label',
      type: 'text',
      required: true,
      admin: { description: 'Shown to customers, e.g. "Pack of 3".' },
    },
    {
      name: 'bottles',
      type: 'number',
      required: true,
      min: 1,
      admin: { step: 1, description: 'Bottles in this pack.' },
      validate: (v: number | null | undefined) =>
        (v !== null && v !== undefined && Number.isInteger(v) && v >= 1) ||
        'Whole number, at least 1.',
    },
    { name: 'sku', label: 'SKU', type: 'text', unique: true, index: true },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Shown when this pack is picked.' },
    },
    rupees('price', {
      label: 'Price (MRP incl. GST)',
      description:
        'One-time price in rupees, for example 499. Empty shows ₹XXX and the pack cannot be bought.',
    }),
    {
      name: 'stock',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
      admin: { step: 1, description: 'Packs available to sell. Each paid order reduces it.' },
      validate: (v: number | null | undefined) =>
        (v !== null && v !== undefined && Number.isInteger(v) && v >= 0) ||
        'Whole number, 0 or more.',
      access: { read: isAdminField },
    },
    {
      name: 'paused',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tick to stop selling this pack even if stock remains.' },
      access: { read: isAdminField },
    },
    { name: 'sortOrder', label: 'Sort order', type: 'number', defaultValue: 0 },
  ],
  defaultSort: 'sortOrder',
}
