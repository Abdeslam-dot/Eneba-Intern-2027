import { expect, test, type Page } from '@playwright/test'

/**
 * The customer journey from the assignment brief, in a real browser against the real API:
 * Homepage → Search → Product → choose seller offer → Add to cart → Login → Checkout →
 * Simulated payment → Digital key delivery → Order history.
 */

async function signInAsDemo(page: Page) {
  await page.getByRole('button', { name: 'Fill in demo account' }).click()
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('full customer journey: search, buy as a guest who signs in, receive the key, see it in history', async ({ page }) => {
  // Homepage: every block comes from the backend.
  await page.goto('/')
  for (const title of ['Best sellers', 'Special deals', 'New arrivals']) {
    await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible()
  }

  // Global search with a typo, from the header.
  const search = page.getByRole('combobox', { name: /Search games/ })
  await search.fill('minecrat')
  await expect(page.getByRole('option', { name: /Minecraft/ })).toBeVisible()
  await search.press('Enter')
  await expect(page).toHaveURL(/\/search\?q=minecrat/)
  await expect(page.getByRole('heading', { level: 1, name: 'Results for “minecrat”' })).toBeVisible()

  // Product page: compare sellers and pick the best price.
  await page.getByRole('link', { name: /Minecraft/ }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Minecraft' })).toBeVisible()
  const bestOffer = page.getByRole('listitem').filter({ hasText: 'Best price' })
  const sellerName = (await bestOffer.locator('p.font-bold').first().textContent())!.trim()
  await bestOffer.getByRole('button', { name: /^Add to cart/ }).click()

  // Guests are asked to sign in; the chosen offer is added right after.
  await expect(page).toHaveURL(/\/login$/)
  await signInAsDemo(page)
  await expect(page).toHaveURL(/\/cart$/)
  await expect(page.getByText('Item added to your cart.')).toBeVisible()
  await expect(page.getByLabel('Cart items').getByRole('listitem')).toHaveCount(1)
  await expect(page.getByText(`Sold by ${sellerName}`)).toBeVisible()
  const total = (await page.getByLabel('Order summary').locator('dd').last().textContent())!.trim()

  // Checkout with the demo payment.
  await page.getByRole('link', { name: 'Go to checkout' }).click()
  await expect(page.getByText(/DEMO PAYMENT: no real money/)).toBeVisible()
  await page.getByRole('button', { name: `Pay ${total} (demo)` }).click()

  // Key delivery.
  await expect(page.getByRole('heading', { level: 1, name: 'Payment successful' })).toBeVisible()
  await expect(page.getByLabel('Hidden activation key')).toHaveText(/^DEMO-•••••-•••••-•••••-[A-Z0-9]{5}$/)
  await page.getByRole('button', { name: 'Reveal' }).click()
  const key = (await page.getByLabel('Activation key', { exact: true }).textContent())!.trim()
  expect(key).toMatch(/^DEMO-([A-Z0-9]{5}-){3}[A-Z0-9]{5}$/)
  await expect(page.getByRole('link', { name: /^Cart, 0 items/ })).toBeVisible() // cart emptied

  // Order history and details show the same key.
  await page.getByRole('button', { name: /Demo Customer/ }).click()
  await page.getByRole('menuitem', { name: 'My orders' }).click()
  const newest = page.getByRole('link', { name: /Order #/ }).first()
  await expect(newest).toContainText('Paid')
  await expect(newest).toContainText('Minecraft')
  await newest.click()
  await page.getByRole('button', { name: 'Reveal' }).click()
  await expect(page.getByLabel('Activation key', { exact: true })).toHaveText(key)
})

test('declined demo payment sells nothing, keeps the cart, and a retry succeeds', async ({ page }) => {
  await page.goto('/login')
  await signInAsDemo(page)
  await expect(page).toHaveURL('/')

  await page.goto('/product/hades-ii-steam-global')
  await page.getByRole('listitem').filter({ hasText: 'Best price' }).getByRole('button', { name: /^Add to cart/ }).click()
  await expect(page.getByText(/to your cart\./)).toBeVisible()

  await page.goto('/checkout')
  await page.getByLabel(/Simulate declined payment/).check()
  await page.getByRole('button', { name: /^Pay/ }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Payment declined' })).toBeVisible()
  await expect(page.getByLabel(/activation key/i)).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Cart, 1 item/ })).toBeVisible()

  await page.getByRole('link', { name: 'Try again' }).click()
  await page.getByRole('button', { name: /^Pay/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Payment successful' })).toBeVisible()
})

test('registration, protected pages and sign-out', async ({ page }) => {
  await page.goto('/orders')
  await expect(page).toHaveURL(/\/login$/) // guests cannot see orders

  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByLabel('Name').fill('E2E Tester')
  await page.getByLabel('Email').fill(`e2e-${Date.now()}@example.test`)
  await page.getByLabel(/^Password/).fill('secret123')
  await page.getByLabel('Confirm password').fill('secret123')
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page).toHaveURL(/\/orders$/) // back to where they wanted to go
  await expect(page.getByText('No orders yet')).toBeVisible()

  await page.getByRole('button', { name: /E2E Tester/ }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await page.goto('/cart')
  await expect(page).toHaveURL(/\/login$/)
})
