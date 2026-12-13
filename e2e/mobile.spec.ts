import { expect, test } from '@playwright/test'

test('mobile viewport: home renders, menu opens, shop is usable', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()

  // Hamburger opens the category drawer
  await page.getByRole('button', { name: /open menu/i }).click()
  await expect(page.getByRole('link', { name: 'Smartphones' }).first()).toBeVisible()
  await page.getByRole('button', { name: /close menu/i }).click()

  await page.goto('/shop')
  await expect(page.locator('article').first()).toBeVisible()

  // No horizontal scroll on mobile
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2)
})

test('mobile: add to cart and reach checkout', async ({ page }) => {
  await page.goto('/product/anker-powercore-20000')
  await page.getByRole('button', { name: /add to cart/i }).first().click()
  await page.goto('/cart')
  await expect(page.getByText('Anker PowerCore').first()).toBeVisible()
  await page.getByRole('link', { name: /proceed to checkout/i }).click()
  await expect(page).toHaveURL(/\/checkout/)
  await expect(page.getByRole('button', { name: /pay ₦|pay .* securely/i })).toBeVisible()
})
