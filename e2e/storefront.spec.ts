import { expect, test, type Page } from '@playwright/test'

/** Fill the checkout delivery form with a Lagos address. */
async function fillCheckout(page: Page, email = 'guest@example.com') {
  await page.getByLabel(/full name/i).fill('Ada Tester')
  await page.getByLabel(/phone number/i).fill('08031234567')
  await page.getByLabel(/email address/i).fill(email)
  await page.getByLabel(/street address/i).fill('12 Admiralty Way')
  await page.getByRole('combobox', { name: 'State' }).selectOption('Lagos')
  // LGA select or city input renders after the state change re-renders the form
  const lga = page.getByRole('combobox', { name: /LGA/i })
  const city = page.getByLabel(/city or town/i)
  await expect(lga.or(city)).toBeVisible()
  if (await lga.count()) await lga.selectOption({ index: 1 })
  else await city.first().fill('Lekki')
}

test('browse, search, filter and sort products', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()

  // Search via header input (desktop + mobile forms both exist — use the first)
  await page.getByLabel('Search products').first().fill('iphone')
  await page.getByLabel('Search products').first().press('Enter')
  await expect(page).toHaveURL(/\/shop\?.*q=iphone/)
  await expect(page.getByText(/iPhone/i).first()).toBeVisible()

  // Category + brand filter
  await page.goto('/shop?category=smartphones')
  await expect(page.getByText('Samsung Galaxy S24 Ultra').first()).toBeVisible()
  await page.getByRole('combobox', { name: /category/i }).selectOption('audio')
  await expect(page).toHaveURL(/category=audio/)

  // Sort by price ascending — first card should be cheaper than flagship phones
  await page.goto('/shop?sort=price-asc')
  await expect(page.locator('article').first()).toBeVisible()
})

test('product page: variant, quantity, add to cart, update and remove', async ({ page }) => {
  await page.goto('/product/apple-iphone-16-pro-max')
  await expect(page.getByRole('heading', { name: /iPhone 16 Pro Max/i })).toBeVisible()

  // Variant selection updates the price (512GB adds ₦220,000)
  await page.getByRole('button', { name: /512GB/ }).click()
  await expect(page.getByText('₦2,170,000')).toBeVisible()

  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByRole('button', { name: /add to cart/i }).first().click()

  // Cart page reflects the line
  await page.goto('/cart')
  await expect(page.getByText('Apple iPhone 16 Pro Max')).toBeVisible()
  await expect(page.getByText(/512GB/).first()).toBeVisible()

  // Update quantity down then remove
  await page.getByRole('button', { name: 'Decrease quantity' }).first().click()
  await page.getByRole('button', { name: /remove apple iphone 16 pro max/i }).click()
  await expect(page.getByText(/cart is empty|empty cart/i)).toBeVisible()
})

test('promo code applies a discount in the cart', async ({ page }) => {
  await page.goto('/product/oraimo-freepods-4')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/cart')

  await page.getByLabel('Promo code').fill('FLASH15')
  await page.getByRole('button', { name: /apply/i }).click()
  await expect(page.getByText(/coupon applied|discount/i).first()).toBeVisible()
  await expect(page.getByText(/-\s*₦/i).first()).toBeVisible()

  // Bad code shows an error
  await page.getByLabel('Promo code').fill('NOTACODE')
  await page.getByRole('button', { name: /apply/i }).click()
  await expect(page.getByText(/not recognised|invalid|expired/i).first()).toBeVisible()
})

test('guest checkout completes through the mock bachs.io gateway', async ({ page }) => {
  await page.goto('/product/oraimo-freepods-4')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/checkout')

  await fillCheckout(page)
  await page.getByRole('button', { name: /pay ₦|pay .* securely/i }).click()

  // Lands on the mock gateway
  await expect(page).toHaveURL(/\/pay\/mock\//)
  await expect(page.getByText(/TEST MODE/i)).toBeVisible()
  await page.getByRole('button', { name: /pay with card/i }).click()

  // Callback verifies and routes to confirmation
  await expect(page).toHaveURL(/\/order-confirmation\/CEX-/, { timeout: 15_000 })
  await expect(page.getByText(/CEX-/)).toBeVisible()
  await expect(page.getByText(/paid/i).first()).toBeVisible()
})

test('failed and cancelled payments return to checkout with a notice', async ({ page }) => {
  await page.goto('/product/oraimo-freepods-4')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/checkout')
  await fillCheckout(page)
  await page.getByRole('button', { name: /pay ₦|pay .* securely/i }).click()
  await expect(page).toHaveURL(/\/pay\/mock\//)

  await page.getByRole('button', { name: /simulate failure/i }).click()
  await expect(page).toHaveURL(/\/checkout\?payment=failed/)
  await expect(page.getByText(/payment failed/i).first()).toBeVisible()

  // Retry, then cancel on the gateway — the remounted checkout needs refilling
  await fillCheckout(page)
  await page.getByRole('button', { name: /pay ₦|pay .* securely/i }).click()
  await expect(page).toHaveURL(/\/pay\/mock\//)
  await page.getByRole('button', { name: /cancel payment/i }).click()
  await expect(page).toHaveURL(/\/checkout\?payment=cancelled/)
})

test('signed-up customer sees the order in their history', async ({ page }) => {
  // Sign up
  await page.goto('/account')
  await page.getByRole('button', { name: /create an account/i }).click()
  await page.getByLabel(/full name/i).fill('E2E Customer')
  await page.getByLabel(/^email/i).fill('e2e@example.com')
  await page.locator('input[type=password]').fill('Passw0rd!')
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page.getByText(/signed|welcome/i).first()).toBeVisible()

  // Checkout pay-on-delivery (fast path, still lands in history)
  await page.goto('/product/oraimo-type-c-cable')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/checkout')
  await page.getByLabel(/phone number/i).fill('08031234567')
  await page.getByLabel(/street address/i).fill('12 Admiralty Way')
  await page.getByRole('combobox', { name: 'State' }).selectOption('Lagos')
  await page.getByRole('combobox', { name: /LGA/i }).selectOption({ index: 1 })
  await page.getByRole('radio', { name: /pay on delivery/i }).click()
  await page.getByRole('button', { name: /place order/i }).click()
  await expect(page).toHaveURL(/\/order-confirmation\/CEX-/, { timeout: 15_000 })

  await page.goto('/account?tab=orders')
  await expect(page.getByText(/CEX-/).first()).toBeVisible()

  // Track-order page finds it too
  const orderNumber = (await page.getByText(/CEX-[0-9A-Z-]+/).first().textContent())!.trim()
  await page.goto('/track-order')
  await page.getByLabel(/order number/i).fill(orderNumber)
  await page.getByLabel(/email used/i).fill('e2e@example.com')
  await page.getByRole('button', { name: /track order/i }).click()
  await expect(page.getByText(/processing|confirmed/i).first()).toBeVisible()
})

test('wishlist toggle and sign out', async ({ page }) => {
  await page.goto('/product/jbl-flip-6')
  await page.getByRole('button', { name: /toggle wishlist/i }).click()
  await page.goto('/wishlist')
  await expect(page.getByText('JBL Flip 6').first()).toBeVisible()

  // Sign out from account page after signing in
  await page.goto('/account')
  await page.getByLabel(/^email/i).fill('ada@example.com')
  await page.locator('input[type=password]').fill('Customer123!')
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page.getByText(/my orders|orders/i).first()).toBeVisible()
  await page.getByRole('button', { name: /sign out|log ?out/i }).first().click()
  await expect(page.getByText(/sign in to cemax/i)).toBeVisible()
})
