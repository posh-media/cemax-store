import { expect, test, type Page } from '@playwright/test'

/** Navigates to /admin — signs in only if the login gate appears. */
async function adminSignIn(page: Page) {
  await page.goto('/admin')
  const email = page.getByLabel(/email/i)
  const needsLogin = await email
    .waitFor({ state: 'visible', timeout: 5_000 })
    .then(() => true)
    .catch(() => false)
  if (needsLogin) {
    await email.fill('admin@cemax.store')
    await page.locator('input[type=password]').fill('CemaxAdmin123!')
    await page.getByRole('button', { name: /sign in/i }).click()
  }
  await expect(page.getByRole('heading', { name: 'Dashboard' }), { timeout: 15_000 }).toBeVisible()
}

test('admin gate redirects unauthenticated visitors', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login/)
})

test('admin creates a product and it appears on the storefront', async ({ page }) => {
  await adminSignIn(page)

  await page.getByRole('link', { name: 'Products' }).click()
  await page.getByRole('button', { name: /new product/i }).click()

  await page.getByLabel('Name', { exact: true }).fill('E2E Test Speaker')
  await page.getByRole('combobox', { name: 'Category' }).selectOption('audio')
  await page.getByRole('combobox', { name: 'Brand' }).selectOption('jbl')
  await page.getByLabel('Price (₦)', { exact: true }).fill('45000')
  await page.getByLabel('Stock', { exact: true }).fill('7')
  await page.getByRole('button', { name: /create product/i }).click()
  await expect(page.getByText('Product created')).toBeVisible()

  // Storefront reflects the new product
  await page.goto('/shop?category=audio')
  await expect(page.getByText('E2E Test Speaker').first()).toBeVisible()
  await page.goto('/product/e2e-test-speaker')
  await expect(page.getByRole('heading', { name: 'E2E Test Speaker' })).toBeVisible()

  // Back in admin: unpublish, then confirm it disappears
  await adminSignIn(page)
  await page.getByRole('link', { name: 'Products' }).click()
  await page.getByLabel('Search products').fill('E2E Test Speaker')
  await page.getByRole('button', { name: /edit e2e test speaker/i }).click()
  await page.getByRole('combobox', { name: 'Status' }).selectOption('draft')
  await page.getByRole('button', { name: /save changes/i }).click()
  await page.goto('/shop?category=audio')
  await expect(page.getByText('E2E Test Speaker')).toHaveCount(0)
})

test('admin changes an order status through allowed transitions', async ({ page }) => {
  // Place a POD order as a guest first
  await page.goto('/product/oraimo-type-c-cable')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/checkout')
  await page.getByLabel(/full name/i).fill('POD Buyer')
  await page.getByLabel(/phone number/i).fill('08031234567')
  await page.getByLabel(/email address/i).fill('pod@example.com')
  await page.getByLabel(/street address/i).fill('5 Broad Street')
  await page.getByRole('combobox', { name: 'State' }).selectOption('Lagos')
  await page.getByRole('combobox', { name: /LGA/i }).selectOption({ index: 1 })
  await page.getByRole('radio', { name: /pay on delivery/i }).click()
  await page.getByRole('button', { name: /place order/i }).click()
  await expect(page).toHaveURL(/\/order-confirmation\/CEX-/)
  const orderNumber = (await page.getByText(/CEX-[0-9A-Z-]+/).first().textContent())!
    .match(/CEX-[0-9A-Z-]+/)![0]

  await adminSignIn(page)
  await page.getByRole('link', { name: 'Orders' }).click()
  await page.getByRole('row', { name: new RegExp(orderNumber) }).click()
  await expect(page.getByText(/order CEX-/i)).toBeVisible()

  // processing → shipped is allowed
  await page.getByRole('button', { name: 'shipped', exact: true }).click()
  await expect(page.getByText(new RegExp(`${orderNumber} → shipped`))).toBeVisible()
  // refunded is not reachable from shipped — the chip stays disabled
  await expect(page.getByRole('button', { name: 'refunded', exact: true })).toBeDisabled()
})

test('admin manages coupons and banners', async ({ page }) => {
  await adminSignIn(page)

  // Create a coupon, apply it on the storefront
  await page.getByRole('link', { name: 'Coupons' }).click()
  await page.getByRole('button', { name: /new coupon/i }).click()
  await page.getByLabel('Code').fill('E2E25')
  await page.getByRole('combobox', { name: 'Type' }).selectOption('fixed')
  await page.getByLabel(/amount off/i).fill('5000')
  await page.getByRole('button', { name: /save coupon/i }).click()
  await expect(page.getByText('Coupon saved')).toBeVisible()

  await page.goto('/product/oraimo-type-c-cable')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/cart')
  await page.getByLabel('Promo code').fill('E2E25')
  await page.getByRole('button', { name: /apply/i }).click()
  // Fixed ₦5,000 coupon caps at the ₦4,500 cable price
  await expect(page.getByText(/-\s*₦4,500/)).toBeVisible()

  // Toggle a banner off and confirm homepage no longer shows its title
  await adminSignIn(page)
  await page.getByRole('link', { name: 'Banners' }).click()
  await page.getByRole('switch', { name: /deals up to 30% off/i }).click()
  await page.goto('/')
  await expect(page.getByText('Deals up to 30% off')).toHaveCount(0)
})
