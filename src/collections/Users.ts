import type { CollectionConfig } from 'payload'

/**
 * Admin users (the owners). Storefront customers are a separate collection
 * added with the data model, so a customer can never reach /admin.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', group: 'Settings' },
  auth: {
    tokenExpiration: 60 * 60 * 8, // 8 hours
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000, // 15 minutes
  },
  fields: [],
}
