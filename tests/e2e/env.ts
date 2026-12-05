import os from 'node:os'
import path from 'node:path'

/**
 * The browser tests run against their own database, seeded with demo data, on their own
 * port. They never touch the development database and never reuse a dev server.
 */
export const E2E_PORT = 3100
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? 'postgres://zzz:zzz@localhost:5433/zzz_e2e'
export const E2E_MEDIA_DIR = path.join(os.tmpdir(), 'zzz-e2e-media')

export const e2eEnv = {
  DATABASE_URL: E2E_DATABASE_URL,
  MEDIA_DIR: E2E_MEDIA_DIR,
  PAYLOAD_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e-1',
  NEXT_PUBLIC_SITE_URL: `http://localhost:${E2E_PORT}`,
  UI_PREVIEW: '1',
  // Codes are not readable from a browser test, so use a fixed one. Both are refused on a real https site.
  OTP_PROVIDER: 'console',
  DEV_OTP_CODE: '424242',
}
