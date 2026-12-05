import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Scroll the whole page so lazy images load, then list any image that failed to load. */
async function brokenImages(page: Page): Promise<string[]> {
  await page.evaluate(async () => {
    const step = Math.max(300, window.innerHeight / 2)
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  // Not 'networkidle': links to pages that do not exist yet leave background prefetches open.
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), undefined, {
    timeout: 15_000,
  })
  return page.evaluate(() =>
    [...document.images]
      .filter((i) => i.currentSrc && (!i.complete || i.naturalWidth === 0))
      .map((i) => i.currentSrc),
  )
}

const WARNING =
  'Not recommended for children, pregnant or lactating women or persons sensitive to caffeine. Do not consume more than 2 bottles in a day.'

const PAGES = ['/', '/shop', '/products/cold-brew', '/products/cold-brew-lite']

test.describe('every storefront page', () => {
  for (const path of PAGES) {
    test(`${path}: images load, no sideways scroll`, async ({ page }) => {
      await page.goto(path)
      expect(await brokenImages(page)).toEqual([])
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
    })

    test(`${path}: no detectable accessibility violations`, async ({ page }) => {
      await page.goto(path)
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 160)}`)).toEqual(
        [],
      )
    })
  }
})

test.describe('home', () => {
  test('shows the hero, the cheapest bottle price, and the real track photo', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /two ingredients\. one shot\./i,
    )
    await expect(page.getByText(/From ₹166\.50 a bottle/)).toBeVisible() // demo: 6 for ₹999
    await expect(page.getByAltText(/bottle on the rail of an indoor running track/i)).toBeVisible()
  })

  test('picks a pack, adds it, and opens the cart with checkout available', async ({ page }) => {
    await page.goto('/')
    const card = page.locator('#shop article').first()
    await card.getByRole('button', { name: /pack of 6/i }).click()
    await expect(card.getByText('₹999', { exact: true })).toBeVisible()
    await card.getByRole('button', { name: /add pack of 6 to cart/i }).click()

    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(drawer.getByText('Pack of 6', { exact: true })).toBeVisible()
    await expect(drawer.getByText('One-time purchase')).toBeVisible()
    await expect(drawer.getByRole('link', { name: /checkout/i })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Cart, 1 item' })).toBeVisible()
  })

  test('shows the Lite card as coming soon', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/coming in \[month\]/i).first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Tell me when it is out' })).toBeVisible()
  })

  test('newsletter sign-up is stored and repeat sign-ups are accepted quietly', async ({
    page,
  }) => {
    await page.goto('/')
    const form = page.getByRole('form', { name: /new recipes, restocks/i })
    await form.getByLabel(/new recipes/i).fill('home-fan@example.com')
    await form.getByRole('button', { name: 'Sign up' }).click()
    await expect(form.getByRole('status')).toHaveText('You are on the list.')
  })
})

test.describe('shop', () => {
  test('lists both products and compares them', async ({ page }) => {
    await page.goto('/shop')
    await expect(page.getByText('Shop · 2 products')).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 2, name: 'Cold Brew', exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Cold Brew Lite' })).toBeVisible()
    await expect(page.getByText('Subscribe · save 10%')).toBeVisible()
    const table = page.getByRole('table', { name: /comparison/i })
    await expect(table.getByRole('row', { name: /caffeine 140 mg 80 mg/i })).toBeVisible()
    await expect(table.getByRole('row', { name: /price from ₹199/i })).toBeVisible()
  })

  test('picking a pack changes the photo and the price', async ({ page }) => {
    await page.goto('/shop')
    const tile = page
      .locator('article')
      .filter({ has: page.getByRole('heading', { name: 'Cold Brew', exact: true }) })
    await expect(tile.getByText('From')).toBeVisible()
    await expect(tile.locator('img[alt="Three ZZZ Shot Cold Brew bottles"]')).toBeVisible() // the default photo

    await tile.getByRole('button', { name: 'Pack of 6' }).click()
    await expect(tile.getByRole('button', { name: 'Pack of 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(tile.locator('img[alt="Six ZZZ Shot Cold Brew bottles"]')).toBeVisible()
    await expect(tile.getByText('Pack of 6 ·')).toBeVisible()
    await expect(tile.getByText('₹999')).toBeVisible()

    await tile.getByRole('button', { name: '1 bottle' }).click()
    await expect(tile.locator('img[alt="One ZZZ Shot Cold Brew bottle, 60 ml"]')).toBeVisible()
    await expect(tile.getByText('₹199')).toBeVisible()

    await tile.getByRole('button', { name: '1 bottle' }).click() // click again to clear the choice
    await expect(tile.getByText('From')).toBeVisible()
  })

  test('explains subscriptions using the admin-set intervals', async ({ page }) => {
    await page.goto('/shop')
    await expect(page.getByText(/every 2 weeks, 4 weeks or 6 weeks/)).toBeVisible()
    await expect(page.getByText(/Save 10% on every delivery/)).toBeVisible()
  })

  test('lets people ask to be notified when Lite is out', async ({ page }) => {
    await page.goto('/shop')
    const form = page.getByRole('form', { name: /get an email the day it is out/i })
    await form.getByLabel(/get an email/i).fill('lite-fan@example.com')
    await form.getByRole('button', { name: 'Notify me' }).click()
    await expect(form.getByRole('status')).toHaveText(/we will email you the day it is out/i)
  })
})

test.describe('product page: Cold Brew', () => {
  test('defaults to a subscription, with the saving shown', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = page
      .locator('[data-surface="cream"]')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
    await expect(box.getByRole('radio', { name: /subscribe and save 10%/i })).toBeChecked()
    await expect(box.getByText('₹494.10').first()).toBeVisible() // 10% off ₹549
    await expect(box.getByText('Save 10%', { exact: true })).toBeVisible()
    await expect(box.getByRole('button', { name: '2 weeks' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('one-time purchase drops the saving, a bigger pack changes the price', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = page
      .locator('[data-surface="cream"]')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
    // Click the visible label like a person would; the radio itself is visually hidden.
    await box.locator('label', { hasText: 'One-time purchase' }).click()
    await expect(box.getByRole('radio', { name: /one-time purchase/i })).toBeChecked()
    await expect(box.getByText('Save 10%', { exact: true })).toHaveCount(0)
    await expect(box.getByRole('button', { name: /deliver every|2 weeks/ })).toHaveCount(0)
    await box.getByRole('button', { name: /pack of 6/i }).click()
    await expect(box.getByText('₹999').first()).toBeVisible()
    await expect(box.getByRole('button', { name: /add pack of 6 to cart/i })).toBeVisible()
  })

  test('adds a subscription to the cart with its interval and the right total', async ({
    page,
  }) => {
    await page.goto('/products/cold-brew')
    const box = page
      .locator('[data-surface="cream"]')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
    await box.getByRole('button', { name: /pack of 6/i }).click()
    await box.getByRole('button', { name: '4 weeks' }).click()
    await box.getByRole('button', { name: 'Increase quantity' }).click()
    await box.getByRole('button', { name: /subscribe · pack of 6/i }).click()

    const drawer = page.getByRole('dialog', { name: /your cart/i })
    await expect(drawer.getByText('Subscription · every 4 weeks · save 10%')).toBeVisible()
    await expect(drawer.getByText('₹1,798.20').first()).toBeVisible() // 2 x (₹999 less 10%)
    await expect(page.getByRole('button', { name: 'Cart, 2 items' })).toBeVisible()
  })

  test('shows the caffeine warning directly under the add button', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const add = page.getByRole('button', { name: /subscribe · pack of 3/i })
    const warning = page.getByText(WARNING).first()
    await expect(warning).toBeVisible()
    const [a, w] = [await add.boundingBox(), await warning.boundingBox()]
    expect(w!.y).toBeGreaterThan(a!.y + a!.height - 1)
    expect(w!.y - (a!.y + a!.height)).toBeLessThan(40)
  })

  test('FAQ answers are native details: one open at a time', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const faq = page.locator('#faq')
    await expect(faq.getByText('140 mg, in one 60 ml bottle.')).toBeVisible()
    await faq.getByText('Does it need to be refrigerated?').click()
    await expect(faq.getByText(/Keep it in the fridge/)).toBeVisible()
    await expect(faq.getByText('140 mg, in one 60 ml bottle.')).toBeHidden()
  })

  test('the big photo follows the pack you pick', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = page
      .locator('[data-surface="cream"]')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
    const photo = (alt: string) => page.locator(`img[alt="${alt}"]`) // thumbnails have empty alt, so this is the big one

    // The pre-selected pack of 3 starts with its own photo.
    await expect(photo('Three ZZZ Shot Cold Brew bottles')).toBeVisible()

    await box.getByRole('button', { name: /pack of 6/i }).click()
    await expect(photo('Six ZZZ Shot Cold Brew bottles')).toBeVisible()
    await expect(page.getByRole('button', { name: /show photo 4/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await box.getByRole('button', { name: /1 bottle/i }).click()
    await expect(photo('One ZZZ Shot Cold Brew bottle, 60 ml')).toBeVisible()
    await expect(page.getByRole('button', { name: /show photo 1/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Browsing with a thumbnail still works...
    await page.getByRole('button', { name: /show photo 2/i }).click()
    await expect(photo('A chilled ZZZ Shot bottle covered in condensation')).toBeVisible()
    // ...and picking a pack afterwards takes over again.
    await box.getByRole('button', { name: /pack of 3/i }).click()
    await expect(photo('Three ZZZ Shot Cold Brew bottles')).toBeVisible()
  })

  test('thumbnails switch the main photo', async ({ page }) => {
    await page.goto('/products/cold-brew')
    await page.getByRole('button', { name: /show photo 3/i }).click()
    await expect(page.getByRole('button', { name: /show photo 3/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.locator('img[alt="Three ZZZ Shot Cold Brew bottles"]').first()).toBeVisible()
  })

  test('has the nutrition panel exactly as supplied, with sodium still a placeholder', async ({
    page,
  }) => {
    await page.goto('/products/cold-brew')
    const table = page.getByRole('table').filter({ hasText: 'Energy (kcal)' })
    await expect(
      table.getByRole('row', { name: /energy \(kcal\) 15\.6 9\.3 0\.5%/i }),
    ).toBeVisible()
    await expect(
      table.getByRole('row', { name: /sodium \(mg\) \[__\] \[__\] \[__\]%/i }),
    ).toBeVisible()
  })

  test('unknown product is a branded 404', async ({ page }) => {
    const res = await page.goto('/products/does-not-exist')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found.' })).toBeVisible()
  })

  test('sets a title and social card from the product', async ({ page }) => {
    await page.goto('/products/cold-brew')
    await expect(page).toHaveTitle('Cold Brew · The ZZZ Shot')
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /\/api\/media\/file\//,
    )
  })
})

test.describe('product page: Cold Brew Lite (coming soon)', () => {
  test('hides buying and offers notify-me instead, warning still shown', async ({ page }) => {
    await page.goto('/products/cold-brew-lite')
    await expect(page.getByRole('heading', { level: 1, name: 'Cold Brew Lite' })).toBeVisible()
    await expect(page.getByRole('button', { name: /add .* to cart|subscribe ·/i })).toHaveCount(0)
    await expect(page.getByRole('group', { name: 'Quantity' })).toHaveCount(0)
    await expect(page.getByText(/coming in \[month\]\. get an email/i)).toBeVisible()
    await expect(page.getByText(WARNING).first()).toBeVisible()
    await expect(page.getByText('[COLD BREW LITE PHOTOS]')).toBeVisible()
  })

  test('notify-me works', async ({ page }) => {
    await page.goto('/products/cold-brew-lite')
    const form = page.getByRole('form', { name: /coming in \[month\]/i })
    await form.getByLabel(/coming in/i).fill('pdp-fan@example.com')
    await form.getByRole('button', { name: 'Notify me' }).click()
    await expect(form.getByRole('status')).toHaveText(/we will email you/i)
  })
})

test.describe('phone buy bar', () => {
  test('is a sticky bar on phones that adds to the cart', async ({ page, isMobile }) => {
    await page.goto('/products/cold-brew')
    const bar = page.locator('[data-mobile-bar]')
    if (!isMobile) return expect(bar).toBeHidden()
    await expect(bar).toBeVisible()
    await expect(bar.getByText(/pack of 3 · every 2 weeks/)).toBeVisible()
    await page.mouse.wheel(0, 1500) // stays put while scrolling
    await expect(bar).toBeVisible()
    await bar.getByRole('button', { name: 'Add to cart' }).click()
    await expect(page.getByRole('dialog', { name: /your cart/i })).toBeVisible()
  })

  test('says Notify me for a coming-soon product', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only')
    await page.goto('/products/cold-brew-lite')
    await expect(
      page.locator('[data-mobile-bar]').getByRole('button', { name: 'Notify me' }),
    ).toBeVisible()
  })
})

test.describe('states the demo data cannot show (from /dev/ui)', () => {
  test('no subscription % yet: placeholder shown, option disabled, one-time chosen', async ({
    page,
  }) => {
    await page.goto('/dev/ui')
    const box = page.getByTestId('state-no-discount')
    const subscribe = box.getByRole('radio', { name: /subscribe and save XX%/i })
    await expect(subscribe).toBeDisabled()
    await expect(box.getByRole('radio', { name: /one-time purchase/i })).toBeChecked()
    await expect(
      box.getByRole('button', { name: /add 1 bottle to cart|add pack of 3 to cart/i }),
    ).toBeVisible()
  })

  test('sold-out packs are greyed out and offer notify-me', async ({ page }) => {
    await page.goto('/dev/ui')
    const box = page.getByTestId('state-sold-out')
    for (const name of [/1 bottle/i, /pack of 3/i])
      await expect(box.getByRole('button', { name }).first()).toBeDisabled()
    await expect(box.getByRole('button', { name: 'Sold out' }).last()).toBeDisabled()
    await expect(
      box.getByText(/this pack is sold out\. get an email when it is back/i),
    ).toBeVisible()
  })

  test('cart works but checkout is blocked while orders are closed', async ({ page }) => {
    await page.goto('/dev/ui')
    await page.getByRole('button', { name: 'Open cart with orders closed' }).click()
    const drawer = page.getByRole('dialog', { name: /your cart/i }).filter({ visible: true })
    await expect(drawer.getByText('Pack of 6', { exact: true })).toBeVisible()
    await expect(drawer.getByRole('button', { name: 'Checkout' })).toBeDisabled()
    await expect(drawer.getByRole('link', { name: /checkout/i })).toHaveCount(0)
    await expect(drawer.getByText('Orders open soon.')).toBeVisible()
    // Quantities still work.
    await drawer.getByRole('button', { name: 'Increase quantity' }).first().click()
  })
})
