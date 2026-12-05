/**
 * Usage: pnpm db:import-pincodes <file.csv>
 * Columns (header row required): pincode, city, state, serviceable, codAvailable, minDays, maxDays
 * Only `pincode` is required. serviceable/codAvailable default to yes. Existing pincodes are updated.
 */
import fs from 'node:fs'
import config from '@payload-config'
import { getPayload } from 'payload'

import { parsePincodeCsv } from '@/lib/pincode-csv'

const file = process.argv[2]
if (!file) {
  console.error('Usage: pnpm db:import-pincodes <file.csv>')
  process.exit(1)
}

const { rows, errors } = parsePincodeCsv(fs.readFileSync(file, 'utf8'))
if (errors.length) {
  console.error(`Not imported. Fix these ${errors.length} problem(s) and try again:`)
  for (const e of errors) console.error(`  line ${e.line}: ${e.message}`)
  process.exit(1)
}

const payload = await getPayload({ config })
let created = 0
let updated = 0
for (const row of rows) {
  const found = await payload.find({
    collection: 'pincodes',
    where: { pincode: { equals: row.pincode } },
    limit: 1,
    depth: 0,
  })
  if (found.docs[0]) {
    await payload.update({ collection: 'pincodes', id: found.docs[0].id, data: row })
    updated++
  } else {
    await payload.create({ collection: 'pincodes', data: row })
    created++
  }
}
console.log(`Pincodes: ${created} created, ${updated} updated.`)
process.exit(0)
