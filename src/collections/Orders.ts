import type { CollectionConfig } from 'payload'

import { adminOnly } from '@/access'
import { rupees } from '@/fields/rupees'
import {
  generateOrderNumber,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '@/lib/orders'

/**
 * An order is a snapshot: names, packs and prices are copied from the catalogue at the
 * moment of purchase so later price changes never rewrite history. Orders are created by
 * the checkout code, not typed by hand; admins update status and tracking.
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderNumber',
    defaultColumns: [
      'orderNumber',
      'status',
      'paymentMethod',
      'paymentStatus',
      'total',
      'createdAt',
    ],
    group: 'Sales',
  },
  access: { ...adminOnly, delete: () => false }, // orders are cancelled, never deleted
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (operation === 'create' && data && !data.orderNumber)
          data.orderNumber = generateOrderNumber()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'orderNumber',
      label: 'Order number',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'idempotencyKey',
      type: 'text',
      unique: true,
      index: true,
      admin: { hidden: true, readOnly: true },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'awaiting-payment',
      options: [...ORDER_STATUSES],
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    {
      type: 'row',
      fields: [
        { name: 'contactPhone', label: 'Phone', type: 'text', required: true },
        { name: 'contactEmail', label: 'Email', type: 'email' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      fields: [
        { name: 'variant', type: 'relationship', relationTo: 'variants' },
        { name: 'productName', label: 'Product', type: 'text', required: true },
        { name: 'packLabel', label: 'Pack', type: 'text', required: true },
        { name: 'quantity', type: 'number', required: true, min: 1 },
        rupees('unitPrice', {
          description: 'Price per unit when the order was placed.',
          required: true,
        }),
        {
          name: 'purchaseMode',
          label: 'Purchase type',
          type: 'select',
          required: true,
          defaultValue: 'one-time',
          options: [
            { label: 'One-time', value: 'one-time' },
            { label: 'Subscription', value: 'subscription' },
          ],
        },
        { name: 'frequencyLabel', label: 'Delivery frequency', type: 'text' },
      ],
    },
    {
      name: 'totals',
      type: 'group',
      fields: [
        rupees('subtotal', { required: true }),
        rupees('subscriptionSavings', { label: 'Subscription savings' }),
        rupees('discount'),
        rupees('shipping'),
        rupees('codFee', { label: 'COD fee' }),
        rupees('total', { required: true, description: 'What the customer pays, in rupees.' }),
      ],
    },
    {
      name: 'discountCode',
      label: 'Discount code',
      type: 'text',
      admin: { description: 'Code used, copied as text.' },
    },
    {
      name: 'payment',
      type: 'group',
      fields: [
        { name: 'method', type: 'select', required: true, options: [...PAYMENT_METHODS] },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'unpaid',
          options: [...PAYMENT_STATUSES],
        },
        { name: 'razorpayOrderId', label: 'Razorpay order ID', type: 'text', index: true },
        { name: 'razorpayPaymentId', label: 'Razorpay payment ID', type: 'text', index: true },
      ],
    },
    {
      name: 'shippingAddress',
      type: 'group',
      fields: [
        { name: 'fullName', label: 'Full name', type: 'text', required: true },
        { name: 'line1', label: 'Flat, house no., building', type: 'text', required: true },
        { name: 'line2', label: 'Area, street, sector', type: 'text', required: true },
        { name: 'landmark', type: 'text' },
        { name: 'city', type: 'text', required: true },
        { name: 'state', type: 'text', required: true },
        { name: 'pincode', type: 'text', required: true },
      ],
    },
    {
      name: 'gst',
      type: 'group',
      admin: { description: 'Only for business purchases.' },
      fields: [
        { name: 'gstin', label: 'GSTIN', type: 'text', maxLength: 15 },
        { name: 'businessName', label: 'Business name', type: 'text' },
      ],
    },
    {
      name: 'tracking',
      type: 'group',
      fields: [
        { name: 'courier', type: 'text' },
        { name: 'trackingNumber', label: 'Tracking number', type: 'text' },
        { name: 'trackingUrl', label: 'Tracking link', type: 'text' },
      ],
    },
    {
      name: 'subscription',
      type: 'relationship',
      relationTo: 'subscriptions',
      admin: { description: 'Set when this order started or renewed a subscription.' },
    },
    { name: 'internalNote', label: 'Internal note', type: 'textarea' },
  ],
  defaultSort: '-createdAt',
}
