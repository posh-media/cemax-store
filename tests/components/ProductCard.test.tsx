import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ProductCard } from '@/components/product/ProductCard'
import { CartProvider } from '@/context/CartProvider'
import { ToastProvider } from '@/context/ToastProvider'
import { WishlistProvider } from '@/context/WishlistProvider'
import { STORAGE_KEYS, appStore } from '@/lib/storage'
import type { CartItem, Product } from '@/types'

const product = (overrides: Partial<Product> = {}): Product => ({
  id: 'p-card',
  slug: 'card-phone',
  name: 'Card Test Phone',
  categoryId: 'smartphones',
  price: 250000,
  images: ['/x.svg'],
  stock: 6,
  status: 'published',
  createdAt: '2026-01-01T00:00:00Z',
  ...overrides,
})

function renderCard(p: Product) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <CartProvider>
          <WishlistProvider>
            <ProductCard product={p} />
          </WishlistProvider>
        </CartProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

describe('ProductCard', () => {
  it('renders name, price and links to the product page', () => {
    renderCard(product())
    expect(screen.getByText('Card Test Phone')).toBeTruthy()
    expect(screen.getByText('₦250,000')).toBeTruthy()
    const links = screen.getAllByRole('link', { name: 'Card Test Phone' })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]!.getAttribute('href')).toBe('/product/card-phone')
  })

  it('quick-adds a variant-free product to the cart', async () => {
    renderCard(product())
    await userEvent.click(screen.getByRole('button', { name: 'Add to cart' }))
    const items = appStore.get<CartItem[]>(STORAGE_KEYS.cart, [])
    expect(items).toEqual([{ productId: 'p-card', variantKey: undefined, quantity: 1 }])
  })

  it('routes variant products to the picker instead of adding', () => {
    renderCard(
      product({
        variantGroups: [{ name: 'Storage', options: [{ label: '128GB' }, { label: '256GB' }] }],
      }),
    )
    expect(screen.getByRole('link', { name: /choose options/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Add to cart' })).toBeNull()
  })

  it('disables the button when out of stock', () => {
    renderCard(product({ stock: 0 }))
    const button = screen.getByRole('button', { name: 'Out of stock' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('toggles the wishlist', async () => {
    renderCard(product())
    await userEvent.click(screen.getByRole('button', { name: 'Add to wishlist' }))
    expect(appStore.get<string[]>(STORAGE_KEYS.wishlist, [])).toContain('p-card')
  })
})
