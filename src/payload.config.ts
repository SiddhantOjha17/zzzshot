import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Addresses } from './collections/Addresses'
import { Customers } from './collections/Customers'
import { DiscountCodes } from './collections/DiscountCodes'
import { LegalPages } from './collections/LegalPages'
import { Media } from './collections/Media'
import { Orders } from './collections/Orders'
import { OtpChallenges } from './collections/OtpChallenges'
import { Pincodes } from './collections/Pincodes'
import { Products } from './collections/Products'
import { Subscribers } from './collections/Subscribers'
import { Subscriptions } from './collections/Subscriptions'
import { Users } from './collections/Users'
import { Variants } from './collections/Variants'
import { SiteSettings } from './globals/SiteSettings'
import { env } from './env'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  serverURL: env.NEXT_PUBLIC_SITE_URL,
  secret: env.PAYLOAD_SECRET,
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · ZZZ Shot admin' },
  },
  collections: [
    Users,
    Media,
    Products,
    Variants,
    Orders,
    Customers,
    Addresses,
    Subscriptions,
    DiscountCodes,
    Pincodes,
    Subscribers,
    LegalPages,
    OtpChallenges,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  // The storefront does not use GraphQL; leaving it off removes an attack surface.
  graphQL: { disable: true },
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL },
    // Schema changes always go through committed migrations (pnpm db:migrate:create),
    // in dev and prod alike, so the prod database is built exactly like local.
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  sharp,
})
