/**
 * Usage: pnpm db:seed          placeholders only (safe anywhere)
 *        pnpm db:seed:demo     also fake prices and stock, for developers
 * (`payload run` swallows --flags, so options are plain words after the script name.)
 */
import fs from 'node:fs'
import config from '@payload-config'
import { getPayload } from 'payload'

import { seed } from '@/seed'

const words = process.argv.slice(2)
const demo = words.includes('demo')
const force = words.includes('force')

if (demo && process.env.NODE_ENV === 'production' && !force) {
  console.error(
    'Refusing to load demo prices and stock with NODE_ENV=production. Pass the word force to override.',
  )
  process.exit(1)
}

const payload = await getPayload({ config })
await seed(payload, { demo }, (m) => console.log(m))
// A running dev server caches the catalogue on disk; this script runs outside it and cannot invalidate that
// cache, so clear it or the old prices keep showing until the cache expires.
for (const dir of ['.next/dev/cache/fetch-cache', '.next/cache/fetch-cache'])
  fs.rmSync(dir, { recursive: true, force: true })
console.log(
  demo ? 'Seeded with DEMO prices and stock. Do not use on a live site.' : 'Seeded placeholders.',
)
process.exit(0)
