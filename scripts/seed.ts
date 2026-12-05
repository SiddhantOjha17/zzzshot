/**
 * Usage: pnpm db:seed          placeholders only (safe anywhere)
 *        pnpm db:seed:demo     also fake prices and stock, for developers
 * (`payload run` swallows --flags, so options are plain words after the script name.)
 */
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
console.log(
  demo ? 'Seeded with DEMO prices and stock. Do not use on a live site.' : 'Seeded placeholders.',
)
process.exit(0)
