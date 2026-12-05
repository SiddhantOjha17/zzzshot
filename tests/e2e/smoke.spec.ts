import { expect, test } from '@playwright/test'

test('home renders and does not scroll sideways', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/two ingredients/i)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})

test('health endpoint reports the database is reachable', async ({ request }) => {
  const res = await request.get('/api/health')
  expect(res.status()).toBe(200)
  expect(await res.json()).toEqual({ status: 'ok' })
})

test('admin is reachable', async ({ page }) => {
  const res = await page.goto('/admin')
  expect(res?.ok()).toBe(true)
})
