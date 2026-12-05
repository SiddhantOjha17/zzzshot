import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'
import type { Payload } from 'payload'

/** Payload against the test database. tests/global-setup.ts has already created and migrated it. */
export async function getTestPayload(): Promise<Payload> {
  const name = new URL(process.env.DATABASE_URL!).pathname.slice(1)
  if (!name.endsWith('_test'))
    throw new Error(`Refusing to run tests against "${name}": name must end in _test`)
  return getPayload({ config })
}

/** Empties every table (keeps the migrations table) and the upload folder so each test starts clean. */
export async function resetDatabase(payload: Payload) {
  // Files left over from an earlier test make Payload rename new uploads (pack-3 -> pack-31).
  const dir = process.env.MEDIA_DIR
  if (dir) fs.rmSync(dir, { recursive: true, force: true })

  const { rows } = await payload.db.pool.query(
    `select tablename from pg_tables where schemaname = 'public' and tablename <> 'payload_migrations'`,
  )
  if (!rows.length) return
  const list = rows.map((r: { tablename: string }) => `"${r.tablename}"`).join(', ')
  await payload.db.pool.query(`truncate table ${list} restart identity cascade`)
}

export const asAdmin = { collection: 'users', id: 1, email: 'admin@example.com' } as never
export const asCustomer = { collection: 'customers', id: 1, phone: '9876543210' } as never

export const sampleProduct = (over: Record<string, unknown> = {}) =>
  ({ name: 'Cold Brew', status: 'available', ...over }) as never
