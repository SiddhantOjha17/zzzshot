import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: { read: () => true },
  admin: { useAsTitle: 'alt' },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    // No SVG: user-uploaded SVG can carry scripts.
    mimeTypes: ['image/avif', 'image/webp', 'image/jpeg', 'image/png'],
  },
}
