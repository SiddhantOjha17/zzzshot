import react from '@vitejs/plugin-react'
import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

const TEST_DB = process.env.TEST_DATABASE_URL ?? 'postgres://zzz:zzz@localhost:5433/zzz_test'

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['tests/int/**/*.spec.ts', 'src/**/*.spec.ts'],
    // The Payload tests share one database, so test files run one after another.
    fileParallelism: false,
    globalSetup: ['./tests/global-setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      // Always the test database, never the dev one: tests truncate every table.
      DATABASE_URL: TEST_DB,
      MEDIA_DIR: path.join(os.tmpdir(), 'zzz-test-media'),
      PAYLOAD_SECRET: 'test-secret-test-secret-test-secret-123',
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      OTP_PROVIDER: 'console',
      DEV_OTP_CODE: '424242',
    },
  },
})
