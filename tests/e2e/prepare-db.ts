/** Builds a fresh, seeded database for the browser tests. Run by `pnpm e2e`. */
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import { Client } from 'pg'

import { e2eEnv, E2E_DATABASE_URL, E2E_MEDIA_DIR } from './env'

const url = new URL(E2E_DATABASE_URL)
const name = url.pathname.slice(1)
if (!name.endsWith('_e2e')) throw new Error(`E2E database name must end in _e2e, got "${name}"`)

const admin = new Client({
  connectionString: `${url.protocol}//${url.username}:${url.password}@${url.host}/postgres`,
})
await admin.connect().catch((e: Error) => {
  throw new Error(`Cannot reach Postgres at ${url.host}. Start it with: pnpm db:up (${e.message})`)
})
await admin.query('select pg_terminate_backend(pid) from pg_stat_activity where datname = $1', [
  name,
])
await admin.query(`drop database if exists "${name}"`)
await admin.query(`create database "${name}"`)
await admin.end()

fs.rmSync(E2E_MEDIA_DIR, { recursive: true, force: true })
// Cached storefront data from an earlier run (another database) must not leak into this one.
for (const dir of ['.next/dev/cache/fetch-cache', '.next-e2e/dev/cache/fetch-cache']) {
  fs.rmSync(dir, { recursive: true, force: true })
}

const env = { ...process.env, ...e2eEnv, NODE_OPTIONS: '--no-deprecation' }
execSync('pnpm exec payload migrate', { stdio: 'pipe', env })
execSync('pnpm exec payload run scripts/seed.ts demo', { stdio: 'pipe', env })
console.log(`e2e database "${name}" ready`)
