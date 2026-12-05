import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const OTP = '424242' // the fixed development code (see tests/e2e/env.ts)
const uniquePhone = () => `9${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`

async function addPackOfThree(page: Page) {
  await page.goto('/products/cold-brew')
  const box = page
    .locator('[data-surface="cream"]')
    .filter({ has: page.getByRole('heading', { level: 1 }) })
  await box.locator('label', { hasText: 'One-time purchase' }).click()
  await box.getByRole('button', { name: /add pack of 3 to cart/i }).click()
  await page
    .getByRole('dialog', { name: /your cart/i })
    .getByRole('link', { name: /checkout/i })
    .click()
  await expect(page).toHaveURL(/\/checkout$/)
}

async function signIn(page: Page, phone = uniquePhone()) {
  await page.getByRole('textbox', { name: 'Mobile number' }).fill(phone)
  await page.getByRole('button', { name: 'Send OTP' }).click()
  await expect(page.getByText(/enter the 6-digit code sent to/i)).toBeVisible()
  await page.getByLabel('Digit 1').click()
  await page.keyboard.type(OTP)
  await page.getByRole('button', { name: 'Verify and continue' }).click()
  await expect(page.getByRole('heading', { name: /delivery address/i })).toBeVisible()
  await expect(page.getByLabel('Full name')).toBeVisible()
  return phone
}

/** The order summary. On phones it is folded away until opened. */
async function openSummary(page: Page) {
  const summary = page.locator('aside[aria-label="Order summary"]')
  const toggle = summary.getByRole('button', { name: /show order summary/i })
  if (await toggle.isVisible()) await toggle.click()
  return summary
}

async function fillAddress(page: Page, pincode = '400001') {
  await page.getByLabel('Full name').fill('Asha Rao')
  await page.getByLabel('Pincode').fill(pincode)
  await page.getByLabel('Flat, house no., building').fill('12 Marine View')
  await page.getByLabel('Area, street, sector').fill('Colaba')
  await page.getByLabel('City').fill('Mumbai')
  await page.getByLabel('State').selectOption('Maharashtra')
}

test.describe('checkout: the whole way with cash on delivery', () => {
  test('sign in, deliver to a serviceable pincode, place the order', async ({ page }) => {
    await addPackOfThree(page)
    const phone = await signIn(page)

    await fillAddress(page)
    await expect(page.getByText('We deliver to 400001. Arrives in 1–3 days.')).toBeVisible()
    await page.getByRole('button', { name: 'Continue to payment' }).click()

    // Cash on delivery is the only method that works for now, and it is preselected.
    await expect(page.getByRole('radio', { name: /cash on delivery/i })).toBeChecked()
    await expect(page.getByRole('radio', { name: /^upi/i })).toBeDisabled()
    const summary = await openSummary(page)
    await expect(summary.getByText('₹549').first()).toBeVisible()
    await page.getByRole('button', { name: 'Place order · ₹649' }).click() // 549 + 60 shipping + 40 COD fee

    await expect(page).toHaveURL(/\/order\/ZZZ-[A-Z0-9]{5}$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bottoms Up!!!')
    await expect(page.getByText(`+91 ${phone.slice(0, 5)} ${phone.slice(5)}`)).toBeVisible()
    await expect(page.getByText('Cash on delivery · ₹649 due on delivery')).toBeVisible()
    await expect(page.getByText('Cold Brew · Pack of 3 × 1')).toBeVisible()
    await expect(page.getByText('Arriving')).toBeVisible()

    // The cart is empty afterwards.
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Cart, 0 items' })).toBeVisible()
  })

  test('the order page belongs to its owner: anyone else gets a 404', async ({ page, browser }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await page.getByRole('button', { name: /place order/i }).click()
    await expect(page).toHaveURL(/\/order\/ZZZ-/)
    const url = page.url()

    const stranger = await browser.newContext()
    const res = await (await stranger.newPage()).goto(url)
    expect(res?.status()).toBe(404)
    await stranger.close()
  })

  test('a returning customer finds their saved address', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await page.getByRole('button', { name: /place order/i }).click()
    await expect(page).toHaveURL(/\/order\/ZZZ-/)

    await addPackOfThree(page) // still signed in: no code needed again
    await expect(page.getByRole('radio', { name: /asha rao/i })).toBeChecked()
    await expect(page.getByText(/12 Marine View, Colaba, Mumbai 400001/)).toBeVisible()
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await page.getByRole('button', { name: /place order/i }).click()
    await expect(page).toHaveURL(/\/order\/ZZZ-/)
  })

  test('already signed in: goes straight to the address', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await page.goto('/checkout')
    await expect(page.getByLabel('Full name')).toBeVisible()
    await expect(page.getByText(/· verified/)).toBeVisible()
  })
})

test.describe('checkout: sign-in', () => {
  test('a wrong code is refused with the tries left, the right one then works', async ({
    page,
  }) => {
    await addPackOfThree(page)
    await page.getByRole('textbox', { name: 'Mobile number' }).fill(uniquePhone())
    await page.getByRole('button', { name: 'Send OTP' }).click()
    await page.getByLabel('Digit 1').click()
    await page.keyboard.type('111111')
    await page.getByRole('button', { name: 'Verify and continue' }).click()
    await expect(
      page.getByRole('alert').filter({ hasText: 'That code is not right. 4 tries left.' }),
    ).toBeVisible()
    await expect(page.getByLabel('Full name')).toHaveCount(0)

    // Retype each box with the right digit.
    for (let i = 1; i <= 6; i++) await page.getByLabel(`Digit ${i}`).fill(OTP[i - 1]!)
    await page.getByRole('button', { name: 'Verify and continue' }).click()
    await expect(page.getByLabel('Full name')).toBeVisible()
  })

  test('refuses something that is not a mobile number', async ({ page }) => {
    await addPackOfThree(page)
    await page.getByRole('textbox', { name: 'Mobile number' }).fill('12345')
    await page.getByRole('button', { name: 'Send OTP' }).click()
    await expect(page.locator('#phone-error')).toHaveText('Enter a 10-digit mobile number.')
  })

  test('accepts a number typed with +91 and spaces, and can go back to change it', async ({
    page,
  }) => {
    await addPackOfThree(page)
    const phone = uniquePhone()
    const spaced = `${phone.slice(0, 5)} ${phone.slice(5)}`
    await page.getByRole('textbox', { name: 'Mobile number' }).fill(`+91 ${spaced}`)
    await page.getByRole('button', { name: 'Send OTP' }).click()
    await expect(page.getByText(`Enter the 6-digit code sent to +91 ${spaced}`)).toBeVisible()
    await expect(page.getByText(/resend code in 0:/i)).toBeVisible()
    await page.getByRole('button', { name: 'Change number' }).click()
    await expect(page.getByRole('textbox', { name: 'Mobile number' })).toBeVisible()
  })

  test('asking for a code twice in a row is held back', async ({ page }) => {
    await addPackOfThree(page)
    const phone = uniquePhone()
    await page.getByRole('textbox', { name: 'Mobile number' }).fill(phone)
    await page.getByRole('button', { name: 'Send OTP' }).click()
    await page.getByRole('button', { name: 'Change number' }).click()
    await page.getByRole('textbox', { name: 'Mobile number' }).fill(phone)
    await page.getByRole('button', { name: 'Send OTP' }).click()
    await expect(page.locator('#phone-error')).toContainText(/please wait \d+ seconds/i)
  })
})

test.describe('checkout: delivery area', () => {
  test('a pincode we do not deliver to is blocked, with a way to be told later', async ({
    page,
  }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page, '560001')
    await expect(page.getByText('We do not deliver to 560001 yet.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeDisabled()

    const form = page.getByRole('form', { name: 'Email' })
    await form.getByLabel('Email').fill('bengaluru-fan@example.com')
    await form.getByRole('button', { name: 'Tell me' }).click()
    await expect(form.getByRole('status')).toHaveText(
      'Thanks. We will email you when we deliver to your area.',
    )
  })

  test('a pincode that is not on the list at all is also blocked', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page, '999999')
    await expect(page.getByText('We do not deliver to 999999 yet.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeDisabled()
  })

  test('a pincode without cash on delivery leaves no way to place the order', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page, '400050')
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByRole('radio', { name: /cash on delivery/i })).toBeDisabled()
    await expect(
      page.getByText('Cash on delivery is not available at this pincode.').first(),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: /place order|pay/i })).toBeDisabled()
  })

  test('the form asks for what is missing', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByText('Enter your full name.')).toBeVisible()
    await expect(page.getByText('Enter a 6-digit pincode.')).toBeVisible()
    await expect(page.getByText('Choose your state.')).toBeVisible()
  })

  test('GST details are checked when given', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: /add gst details/i }).click()
    await page.getByLabel('GSTIN').fill('NOT-A-GSTIN')
    await page.getByLabel('Business name').fill('Zzz Traders')
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByText('Enter a valid 15-character GSTIN.')).toBeVisible()
    await page.getByLabel('GSTIN').fill('27JCMPK7334A1ZH')
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByRole('radio', { name: /cash on delivery/i })).toBeVisible()
  })

  test('Change on the address brings back what was typed', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await page.getByRole('button', { name: /change delivery address/i }).click()
    await expect(page.getByLabel('Flat, house no., building')).toHaveValue('12 Marine View')
  })
})

test.describe('checkout: discount code and totals', () => {
  test('a valid code takes money off and an invalid one says why', async ({ page }) => {
    await addPackOfThree(page)
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByRole('radio', { name: /cash on delivery/i })).toBeChecked()
    const summary = await openSummary(page)

    await summary.getByRole('textbox', { name: 'Discount code' }).fill('nope')
    await summary.getByRole('button', { name: 'Apply' }).click()
    await expect(summary.getByRole('alert')).toHaveText('This code is not valid.')

    await summary.getByRole('textbox', { name: 'Discount code' }).fill('welcome10')
    await summary.getByRole('button', { name: 'Apply' }).click()
    await expect(summary.getByText('WELCOME10 applied.')).toBeVisible()
    await expect(summary.getByText('−₹54.90')).toBeVisible() // 10% of 549
    await expect(page.getByRole('button', { name: 'Place order · ₹594.10' })).toBeVisible() // 549 - 54.90 + 60 + 40
  })

  test('free shipping is shown when the order is over the line', async ({ page }) => {
    await page.goto('/products/cold-brew')
    const box = page
      .locator('[data-surface="cream"]')
      .filter({ has: page.getByRole('heading', { level: 1 }) })
    await box.locator('label', { hasText: 'One-time purchase' }).click()
    await box.getByRole('button', { name: /pack of 6/i }).click()
    await box.getByRole('button', { name: /add pack of 6 to cart/i }).click()
    await page
      .getByRole('dialog', { name: /your cart/i })
      .getByRole('link', { name: /checkout/i })
      .click()
    await signIn(page)
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByRole('button', { name: 'Place order · ₹1,039' })).toBeVisible() // 999 + free shipping + 40
    await expect((await openSummary(page)).getByText('Free')).toBeVisible()
  })
})

test.describe('checkout: other states', () => {
  test('an empty cart has nothing to check out', async ({ page }) => {
    await page.goto('/checkout')
    await expect(page.getByRole('heading', { name: 'Nothing to check out.' })).toBeVisible()
  })

  test('checkout is hidden from search and has a quiet header', async ({ page }) => {
    await page.goto('/checkout')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Back to cart' })).toBeVisible()
  })

  test('when orders are closed the checkout page says so (from /dev/ui)', async ({ page }) => {
    await page.goto('/dev/ui')
    const closed = page.getByTestId('state-checkout-closed')
    await expect(closed.getByRole('heading', { name: 'Orders open soon.' })).toBeVisible()
    await expect(closed.getByText(/your cart is saved/i)).toBeVisible()
  })

  test('the pages have no detectable accessibility violations', async ({ page }) => {
    await addPackOfThree(page)
    const scan = async () =>
      (
        await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      ).violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 140)}`)
    expect(await scan()).toEqual([])
    await signIn(page)
    expect(await scan()).toEqual([])
    await fillAddress(page)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await expect(page.getByRole('radio', { name: /cash on delivery/i })).toBeChecked()
    expect(await scan()).toEqual([])
    await page.getByRole('button', { name: /place order/i }).click()
    await expect(page).toHaveURL(/\/order\/ZZZ-/)
    expect(await scan()).toEqual([])
  })

  test('no sideways scroll on checkout or the order page', async ({ page }) => {
    await addPackOfThree(page)
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
    expect(await overflow()).toBe(0)
    await signIn(page)
    await fillAddress(page)
    expect(await overflow()).toBe(0)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    await page.getByRole('button', { name: /place order/i }).click()
    await expect(page).toHaveURL(/\/order\/ZZZ-/)
    expect(await overflow()).toBe(0)
  })
})
