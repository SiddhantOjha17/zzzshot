import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const KEY = 'zzz.cart.v1'
const buyBox = (page: Page) =>
  page.locator('[data-surface="cream"]').filter({ has: page.getByRole('heading', { level: 1 }) })

async function addOneTimePackOfSix(page: Page) {
  await page.goto('/products/cold-brew')
  const box = buyBox(page)
  await box.locator('label', { hasText: 'One-time purchase' }).click()
  await box.getByRole('button', { name: /pack of 6/i }).click()
  await box.getByRole('button', { name: /add pack of 6 to cart/i }).click()
  await expect(
    page.getByRole('dialog', { name: /your cart/i }).getByText('Pack of 6', { exact: true }),
  ).toBeVisible()
}

const stored = (page: Page) => page.evaluate((k) => window.localStorage.getItem(k), KEY)

test.describe('cart is remembered, and prices always come from the server', () => {
  test('survives a reload with the right price', async ({ page }) => {
    await addOneTimePackOfSix(page)
    await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
    await page.getByRole('button', { name: /^Cart,/ }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(drawer.getByText('Pack of 6', { exact: true })).toBeVisible()
    await expect(drawer.getByText('₹999').first()).toBeVisible() // demo price, priced by the server
  })

  test('saves only what, how and how many: never a name or a price', async ({ page }) => {
    await addOneTimePackOfSix(page)
    await expect.poll(() => stored(page)).not.toBeNull()
    const saved = JSON.parse((await stored(page))!)
    expect(saved.v).toBe(1)
    expect(saved.lines).toHaveLength(1)
    expect(Object.keys(saved.lines[0]).sort()).toEqual([
      'frequencyLabel',
      'mode',
      'quantity',
      'variantId',
    ])
    expect(JSON.stringify(saved)).not.toMatch(/999|price|Cold Brew/i)
  })

  test('remembers a subscription and its interval across a reload', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = buyBox(page)
    await box.getByRole('button', { name: '4 weeks' }).click()
    await box.getByRole('button', { name: /subscribe · pack of 3/i }).click()
    await page.reload()
    await page.getByRole('button', { name: /^Cart,/ }).click()
    await expect(
      page
        .getByRole('dialog', { name: /your cart/i })
        .getByText('Subscription · every 4 weeks · save 10%'),
    ).toBeVisible()
  })

  test('removing the last item empties the saved cart', async ({ page }) => {
    await addOneTimePackOfSix(page)
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await drawer.getByRole('button', { name: /^Remove/ }).click()
    await expect(drawer.getByText('Nothing here yet.')).toBeVisible()
    await expect
      .poll(async () => JSON.parse((await stored(page)) ?? '{"lines":[1]}').lines)
      .toEqual([])
    await page.reload()
    await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
  })

  test('the quantity stepper stops at the per-line limit of 10', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = buyBox(page)
    const plus = box.getByRole('button', { name: 'Increase quantity' })
    for (let i = 0; i < 14; i++) if (await plus.isEnabled()) await plus.click()
    await expect(
      box.getByRole('group', { name: 'Quantity' }).getByText('10', { exact: true }),
    ).toBeVisible()
    await expect(plus).toBeDisabled()
  })

  test('two tabs stay in step', async ({ context }) => {
    const a = await context.newPage()
    const b = await context.newPage()
    await b.goto('/')
    await expect(b.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
    await addOneTimePackOfSix(a)
    await expect(b.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible({ timeout: 10_000 })
  })
})

test.describe('a tampered or stale cart is corrected by the server, with a reason', () => {
  const seedStorage = async (page: Page, value: string) => {
    await page.addInitScript(
      ([k, v]) => window.localStorage.setItem(k as string, v as string),
      [KEY, value],
    )
  }
  const line = (variantId: string, extra: Record<string, unknown> = {}) => ({
    variantId,
    mode: 'one-time',
    frequencyLabel: null,
    quantity: 1,
    ...extra,
  })

  test('an item that does not exist is removed and explained', async ({ page }) => {
    await seedStorage(page, JSON.stringify({ v: 1, lines: [line('99999'), line('1')] }))
    await page.goto('/')
    await page.getByRole('button', { name: /^Cart,/ }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(
      drawer.getByText('An item in your cart is no longer available and was removed.'),
    ).toBeVisible()
    await expect(drawer.getByText('1 bottle', { exact: true })).toBeVisible() // the good line stays
    await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  })

  test('an impossible quantity is capped at 10 with a notice', async ({ page }) => {
    await seedStorage(page, JSON.stringify({ v: 1, lines: [line('2', { quantity: 400 })] }))
    await page.goto('/')
    await page.getByRole('button', { name: /^Cart,/ }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(
      drawer.getByText(/the most you can order of cold brew, pack of 3 is 10/i),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cart, 10 items' })).toBeVisible()
    // 10 x ₹549 is over the demo free-shipping threshold of ₹999.
    await expect(drawer.getByText('You have free shipping.')).toBeVisible()
    await expect(drawer.getByText(/away from free shipping/)).toHaveCount(0)
  })

  test('an interval that no longer exists falls back to the first one', async ({ page }) => {
    await seedStorage(
      page,
      JSON.stringify({
        v: 1,
        lines: [line('2', { mode: 'subscription', frequencyLabel: '99 weeks' })],
      }),
    )
    await page.goto('/')
    await page.getByRole('button', { name: /^Cart,/ }).click()
    await expect(
      page
        .getByRole('dialog', { name: /your cart/i })
        .getByText('Subscription · every 2 weeks · save 10%'),
    ).toBeVisible()
  })

  test('garbage in storage is ignored: the shop still works with an empty cart', async ({
    page,
  }) => {
    await seedStorage(page, '{{{ definitely not json')
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('the notice goes away when the cart is closed', async ({ page }) => {
    await seedStorage(page, JSON.stringify({ v: 1, lines: [line('99999'), line('1')] }))
    await page.goto('/')
    await page.getByRole('button', { name: /^Cart,/ }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(drawer.getByRole('status')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /^Cart,/ }).click()
    await expect(drawer.getByText(/no longer available/)).toHaveCount(0)
  })
})
