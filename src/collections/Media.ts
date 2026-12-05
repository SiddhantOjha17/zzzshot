import path from 'path'
import type { CollectionConfig } from 'payload'

import { publicRead } from '@/access'
import { env } from '@/env'

export const Media: CollectionConfig = {
  slug: 'media',
  access: publicRead,
  admin: { useAsTitle: 'alt', group: 'Content' },
  fields: [{ name: 'alt', type: 'text', required: true }],
  upload: {
    staticDir: env.MEDIA_DIR ?? path.resolve(process.cwd(), 'media'),
    // No SVG: user-uploaded SVG can carry scripts.
    mimeTypes: ['image/avif', 'image/webp', 'image/jpeg', 'image/png'],
  },
}
