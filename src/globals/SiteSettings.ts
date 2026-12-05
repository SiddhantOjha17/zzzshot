import type { GlobalConfig } from 'payload'

import { adminOnly, anyone } from '@/access'
import { rupees } from '@/fields/rupees'
import { invalidate } from '@/fields/revalidate'

/** Everything commercial or legal that the owners change without a developer. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Settings' },
  versions: { max: 25 },
  access: { ...adminOnly, read: anyone },
  hooks: { afterChange: [({ doc }) => (invalidate('site-settings'), doc)] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Orders',
          fields: [
            {
              name: 'ordersEnabled',
              label: 'Orders open (master switch)',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Master switch. Leave OFF until the FSSAI licence is issued: while off, nobody can check out.',
              },
            },
            {
              name: 'ordersClosedMessage',
              label: 'Message while orders are closed',
              type: 'text',
              defaultValue: 'Orders open soon.',
              admin: { condition: (d) => !d?.ordersEnabled },
            },
          ],
        },
        {
          label: 'Announcement bar',
          fields: [
            {
              name: 'announcementEnabled',
              label: 'Show announcement bar',
              type: 'checkbox',
              defaultValue: true,
            },
            {
              name: 'announcementText',
              label: 'Announcement text',
              type: 'text',
              defaultValue: 'Free shipping over ₹XXX',
            },
            {
              name: 'announcementLinkLabel',
              label: 'Link text',
              type: 'text',
              defaultValue: 'Subscribe and save XX%',
            },
            {
              name: 'announcementLinkHref',
              label: 'Link address',
              type: 'text',
              defaultValue: '/shop#subscribe',
            },
          ],
        },
        {
          label: 'Shipping and COD',
          fields: [
            rupees('freeShippingThreshold', {
              description: 'Free shipping above this order value. Empty = no free shipping.',
            }),
            rupees('shippingFee', {
              label: 'Shipping fee',
              description: 'Flat shipping charge below the threshold.',
            }),
            rupees('minimumOrderValue', {
              description: 'Smallest order accepted. Empty = no minimum.',
            }),
            {
              name: 'codEnabled',
              label: 'Cash on delivery available',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              type: 'row',
              fields: [
                rupees('codFee', { label: 'COD fee', description: 'Added to COD orders.' }),
                rupees('codMaxOrderValue', {
                  description: 'COD not offered above this. Empty = no limit.',
                }),
              ],
            },
            {
              name: 'deliveryEstimate',
              label: 'Delivery estimate text',
              type: 'text',
              defaultValue: '[Delivery estimate, e.g. X–X days to your pincode]',
            },
          ],
        },
        {
          label: 'Subscriptions',
          fields: [
            {
              name: 'frequencies',
              type: 'array',
              minRows: 1,
              admin: { description: 'Delivery intervals customers can choose.' },
              defaultValue: [{ label: 'X weeks' }, { label: 'Y weeks' }, { label: 'Z weeks' }],
              fields: [
                {
                  name: 'label',
                  type: 'text',
                  required: true,
                  admin: { description: 'e.g. "2 weeks"' },
                },
                {
                  name: 'intervalDays',
                  label: 'Interval (days)',
                  type: 'number',
                  min: 1,
                  admin: { description: 'e.g. 14. Needed before subscriptions can be sold.' },
                },
              ],
            },
          ],
        },
        {
          label: 'Tax and legal',
          fields: [
            { name: 'taxNote', label: 'Tax note', type: 'text', defaultValue: '[Tax note]' },
            {
              name: 'fssaiLicenceNumber',
              label: 'FSSAI licence number',
              type: 'text',
              admin: {
                description: 'Shown in the footer and on product pages. Empty shows a placeholder.',
              },
            },
            { name: 'registeredAddress', label: 'Registered address', type: 'textarea' },
            { name: 'dispatchAddress', label: 'Dispatch address', type: 'textarea' },
            {
              type: 'row',
              fields: [
                { name: 'grievanceOfficerName', label: 'Grievance officer name', type: 'text' },
                { name: 'grievanceOfficerEmail', label: 'Grievance officer email', type: 'email' },
                { name: 'grievanceOfficerPhone', label: 'Grievance officer phone', type: 'text' },
              ],
            },
            {
              name: 'whatsappNumber',
              label: 'WhatsApp number',
              type: 'text',
              admin: { description: 'WhatsApp Business number, when set up.' },
            },
          ],
        },
        {
          label: 'Also available at',
          fields: [
            {
              name: 'alsoAvailableEnabled',
              label: 'Show "Also available at"',
              type: 'checkbox',
              defaultValue: false,
              admin: { description: 'Shows a retailer strip. Off until real listings exist.' },
            },
            {
              name: 'alsoAvailableLinks',
              label: 'Retailer links',
              type: 'array',
              admin: { condition: (d) => !!d?.alsoAvailableEnabled },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'url', type: 'text', required: true },
              ],
            },
          ],
        },
      ],
    },
  ],
}
