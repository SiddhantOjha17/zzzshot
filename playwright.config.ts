import { defineConfig, devices } from '@playwright/test'

import { e2eEnv, E2E_PORT } from './tests/e2e/env'

const baseURL = `http://localhost:${E2E_PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  // Mobile first: the brief tests at 390px before 1280px.
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: process.env.CI
      ? `pnpm exec next start -p ${E2E_PORT}`
      : `pnpm exec next dev -p ${E2E_PORT}`,
    url: `${baseURL}/api/health`,
    // Never reuse a server: it could be pointed at a different database.
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...e2eEnv,
      NODE_OPTIONS: '--no-deprecation',
      // Locally the test dev server must not share a build folder (and lock) with your own `pnpm dev`.
      // CI serves the one production build, so it keeps the default folder.
      ...(process.env.CI ? {} : { NEXT_DIST_DIR: '.next-e2e' }),
    },
  },
})
