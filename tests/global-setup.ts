import { execSync } from 'node:child_process'
import fs from 'node:fs'
import { Client } from 'pg'

/** Once per test run: make sure the test database exists and has the latest schema. */
export default async function setup() {
  if (process.env.MEDIA_DIR) fs.rmSync(process.env.MEDIA_DIR, { recursive: true, force: true })

  const raw = process.env.TEST_DATABASE_URL ?? 'postgres://zzz:zzz@localhost:5433/zzz_test'
  const url = new URL(raw)
  const name = url.pathname.slice(1)
  if (!name.endsWith('_test'))
    throw new Error(`Test database name must end in _test, got "${name}"`)

  const admin = new Client({
    connectionString: `${url.protocol}//${url.username}:${url.password}@${url.host}/postgres`,
  })
  try {
    await admin.connect()
  } catch (e) {
    throw new Error(
      `Cannot reach Postgres at ${url.host}. Start it with: pnpm db:up (${(e as Error).message})`,
    )
  }
  const exists = await admin.query('select 1 from pg_database where datname = $1', [name])
  if (!exists.rowCount) await admin.query(`create database "${name}"`)
  await admin.end()

  // The real CLI applies the committed migrations, exactly as a deploy would.
  execSync('pnpm exec payload migrate', {
    stdio: 'pipe',
    env: {
      ...process.env,
      DATABASE_URL: raw,
      PAYLOAD_SECRET: 'test-secret-test-secret-test-secret-123',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      NODE_OPTIONS: '--no-deprecation',
    },
  })
}

export async function teardown() {
  if (process.env.MEDIA_DIR) fs.rmSync(process.env.MEDIA_DIR, { recursive: true, force: true })
}
