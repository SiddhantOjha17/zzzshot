import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.describe('site shell', () => {
  test('has announcement, header, nav, footer and the brand facts', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/free shipping over/i)).toBeVisible()
    await expect(page.getByRole('banner').getByRole('link', { name: /home/i })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Cart, 0 items' })).toHaveCount(0) // it is a button
    await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByText('GSTIN 27JCMPK7334A1ZH')).toBeVisible()
    await expect(footer.getByText(/FSSAI Lic\. No\. \[X+\]/)).toBeVisible()
    await expect(footer.getByRole('link', { name: 'The ZZZ Shot on Instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/thezzzshot',
    )
  })

  test('main nav does not include FAQ (client decision)', async ({ page, isMobile }) => {
    await page.goto('/')
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click()
    const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
    await expect(nav.getByRole('link')).toHaveText(['Shop', 'Recipes', 'Our Story'])
  })

  test('phone menu opens, closes with Escape and returns focus', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only')
    await page.goto('/')
    const open = page.getByRole('button', { name: 'Open menu' })
    await open.click()
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
    await expect(open).toBeFocused()
  })

  test('skip link jumps to main content', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  })

  test('does not scroll sideways', async ({ page }) => {
    await page.goto('/')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
})

test.describe('cart drawer', () => {
  test('empty state, then filled state with controls', async ({ page }) => {
    await page.goto('/dev/ui')
    await page.getByRole('button', { name: 'Empty cart and open' }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(drawer.getByText('Nothing here yet.')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()

    await page.getByRole('button', { name: 'Fill cart and open' }).click()
    await expect(drawer.getByRole('heading', { name: /your cart 3/i })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cart, 3 items' })).toBeVisible()
    await expect(drawer.getByText(/away from free shipping/i)).toBeVisible()
    await expect(drawer.getByRole('link', { name: /checkout/i })).toHaveAttribute(
      'href',
      '/checkout',
    )

    // Increase the one-time line (2 -> 3) and remove it.
    const oneTime = drawer.getByRole('listitem').filter({ hasText: '1 bottle' })
    await oneTime.getByRole('button', { name: 'Increase quantity' }).click()
    await expect(page.getByRole('button', { name: 'Cart, 4 items' })).toBeVisible()
    await oneTime.getByRole('button', { name: /^Remove/ }).click()
    await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  })

  test('switch to subscription converts the line', async ({ page }) => {
    await page.goto('/dev/ui')
    await page.getByRole('button', { name: 'Fill cart and open' }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await drawer.getByRole('button', { name: /subscribe instead/i }).click()
    await expect(drawer.getByText('One-time purchase')).toHaveCount(0)
  })

  test('closes with the close button and with a click on the backdrop', async ({ page }) => {
    await page.goto('/dev/ui')
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await page.getByRole('button', { name: 'Fill cart and open' }).click()
    await drawer.getByRole('button', { name: 'Close cart' }).click()
    await expect(drawer).toBeHidden()

    await page.getByRole('button', { name: 'Fill cart and open' }).click()
    await page.mouse.click(5, 300)
    await expect(drawer).toBeHidden()
  })

  test('keeps focus off the page behind the drawer and restores it on close', async ({ page }) => {
    await page.goto('/dev/ui')
    const trigger = page.getByRole('button', { name: 'Empty cart and open' })
    await trigger.click()
    const drawer = page.getByRole('dialog', { name: /your cart/i })
    // A modal dialog makes the page inert. Tab may leave the document (browser UI, so the
    // active element becomes <body>) but must never land on header, main or footer content.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      const where = await drawer.evaluate((el) => {
        const active = document.activeElement
        if (!active || active === document.body) return 'outside-document'
        return el.contains(active) ? 'drawer' : 'page-behind'
      })
      expect(where).not.toBe('page-behind')
    }
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
  })
})

test.describe('404', () => {
  test('unknown storefront URL renders the branded 404 with the shell', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found.' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })
})

test.describe('accessibility (axe)', () => {
  for (const path of ['/', '/dev/ui', '/this-page-does-not-exist']) {
    test(`no detectable violations on ${path}`, async ({ page }) => {
      await page.goto(path)
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([])
    })
  }
})
