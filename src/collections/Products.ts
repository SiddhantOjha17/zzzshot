import type { CollectionConfig } from 'payload'

import { adminOnly, publicIf } from '@/access'
import { invalidate } from '@/fields/revalidate'
import { slugify } from '@/lib/slug'

/**
 * One document per product (Cold Brew, Cold Brew Lite, ...). The product page is a
 * single template that renders any of them, so everything on it lives here.
 * Packs and prices are in the `variants` collection.
 */
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'updatedAt'],
    group: 'Catalogue',
  },
  versions: { maxPerDoc: 25 },
  access: {
    ...adminOnly,
    // The public API never shows hidden products.
    read: publicIf({ status: { not_equals: 'hidden' } }),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.name === 'string') data.slug = slugify(data.name)
        return data
      },
    ],
    afterChange: [({ doc }) => (invalidate('products'), doc)],
    afterDelete: [({ doc }) => (invalidate('products'), doc)],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Basics',
          fields: [
            { name: 'name', type: 'text', required: true },
            {
              name: 'slug',
              type: 'text',
              required: true,
              unique: true,
              index: true,
              admin: { description: 'The web address: /products/<slug>. Filled in from the name.' },
              validate: (v: string | null | undefined) =>
                !v ||
                /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) ||
                'Use lower-case letters, numbers and hyphens.',
            },
            {
              name: 'status',
              type: 'select',
              required: true,
              defaultValue: 'coming-soon',
              options: [
                { label: 'Available', value: 'available' },
                { label: 'Coming soon', value: 'coming-soon' },
                { label: 'Hidden', value: 'hidden' },
              ],
              admin: {
                description:
                  'Coming soon hides buying and shows the notify-me form. Hidden removes it from the site.',
              },
            },
            {
              name: 'launchMonth',
              label: 'Launch month',
              type: 'text',
              admin: {
                description: 'Shown for coming-soon products, e.g. [MONTH].',
                condition: (data) => data?.status === 'coming-soon',
              },
            },
            {
              name: 'shortDescription',
              label: 'One-line description',
              type: 'text',
              admin: { description: 'One line under the name.' },
            },
            {
              name: 'sortOrder',
              label: 'Sort order',
              type: 'number',
              defaultValue: 0,
              admin: { description: 'Lower shows first.' },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'volumeMl',
                  label: 'Volume (ml)',
                  type: 'number',
                  required: true,
                  defaultValue: 60,
                  min: 1,
                },
                { name: 'caffeineMg', label: 'Caffeine (mg)', type: 'number', min: 0 },
              ],
            },
            {
              name: 'sweetener',
              type: 'text',
              admin: { description: 'For the comparison table, e.g. "None" or "Monk fruit".' },
            },
          ],
        },
        {
          label: 'Photos',
          fields: [
            {
              name: 'images',
              type: 'array',
              admin: {
                description: 'The first photo is the main one. Leave empty to show a placeholder.',
              },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
            },
          ],
        },
        {
          label: 'Pricing and tax',
          fields: [
            {
              name: 'subscriptionDiscountPercent',
              label: 'Subscribe and save (%)',
              type: 'number',
              min: 0,
              max: 100,
              admin: {
                description:
                  '"Subscribe and save X%". One number for every pack. Empty means this product cannot be subscribed to.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'gstRatePercent',
                  label: 'GST rate (%)',
                  type: 'number',
                  min: 0,
                  max: 100,
                  admin: { description: 'GST rate. Prices you enter are MRP including GST.' },
                },
                {
                  name: 'hsnCode',
                  label: 'HSN code',
                  type: 'text',
                  admin: { description: 'For GST invoices.' },
                },
              ],
            },
          ],
        },
        {
          label: 'Ingredients and claims',
          fields: [
            {
              name: 'ingredients',
              type: 'array',
              fields: [{ name: 'name', type: 'text', required: true }],
              admin: { description: 'In label order. Shown as the big slabs.' },
            },
            {
              name: 'claims',
              type: 'array',
              admin: {
                description:
                  'Allowed claims only. For "Zero sugar" put "Z" in Lead and "ero sugar" in Rest.',
              },
              fields: [
                { name: 'lead', type: 'text', admin: { width: '20%' } },
                { name: 'rest', type: 'text', required: true },
              ],
            },
            {
              name: 'blend',
              type: 'array',
              admin: {
                description:
                  'The split bar, e.g. Arabica 70% and Robusta 30%. Percentages should add to 100.',
              },
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'percent', type: 'number', required: true, min: 0, max: 100 },
              ],
            },
            {
              name: 'specs',
              type: 'array',
              admin: {
                description: 'The short list beside the bar: Arabica, Robusta, Roast, Brew.',
              },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'value', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Nutrition',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'servingSize', label: 'Serving size', type: 'text', defaultValue: '60 ml' },
                {
                  name: 'servingsPerPack',
                  label: 'Servings per pack',
                  type: 'text',
                  defaultValue: '1',
                },
              ],
            },
            {
              name: 'nutritionRows',
              label: 'Nutrition rows',
              type: 'array',
              admin: {
                description:
                  'Copy values from the nutrition panel document, do not retype from memory. Values are text so "<0.1" and "[__]" work.',
              },
              fields: [
                { name: 'label', type: 'text', required: true },
                {
                  type: 'row',
                  fields: [
                    { name: 'per100ml', label: 'Per 100 ml', type: 'text', required: true },
                    { name: 'perServe', label: 'Per serve', type: 'text', required: true },
                    { name: 'rdaPercent', label: '% RDA per serve', type: 'text', required: true },
                  ],
                },
                {
                  name: 'indent',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: { description: 'Indent as an "of which" line.' },
                },
              ],
            },
            {
              name: 'nutritionFootnote',
              label: 'Nutrition footnote',
              type: 'text',
              defaultValue: '*% RDA is based on a 2000 kcal diet. Values are approximate averages.',
            },
          ],
        },
        {
          label: 'How to drink and FAQ',
          fields: [
            {
              name: 'howToDrink',
              label: 'How to drink',
              type: 'array',
              fields: [
                { name: 'title', type: 'text', required: true },
                { name: 'text', type: 'textarea', required: true },
              ],
            },
            {
              name: 'faqs',
              label: 'FAQs',
              type: 'array',
              admin: {
                description: 'Answer only from confirmed facts. Use [Answer pending] otherwise.',
              },
              fields: [
                { name: 'question', type: 'text', required: true },
                { name: 'answer', type: 'textarea', required: true },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'metaTitle', label: 'Meta title', type: 'text', maxLength: 70 },
            {
              name: 'metaDescription',
              label: 'Meta description',
              type: 'textarea',
              maxLength: 160,
            },
            { name: 'ogImage', label: 'Social share image', type: 'upload', relationTo: 'media' },
          ],
        },
      ],
    },
  ],
  // Reads of drafts/hidden items for admins only; deletes are admin-only via adminOnly.
  defaultSort: 'sortOrder',
}
