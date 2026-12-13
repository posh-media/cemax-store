import type { Banner } from '@/types'

/**
 * Homepage hero slides — controlled from Admin → Banners.
 * Images are locally generated SVG placeholders.
 */
export const banners: Banner[] = [
  {
    id: 'bnr-1',
    badge: 'Discover. Shop. Upgrade.',
    title: 'Latest Tech Gadgets',
    subtitle: 'Explore cutting-edge phones, audio and wearables that upgrade your lifestyle.',
    image: '/assets/hero/hero-gadgets.svg',
    ctaLabel: 'Shop Now',
    linkUrl: '/shop',
    accent: '#d9232e',
    priority: 1,
    active: true,
  },
  {
    id: 'bnr-2',
    badge: 'New Arrivals',
    title: 'iPhone 16 Pro Max',
    subtitle: 'Titanium. A18 Pro. The most powerful iPhone ever — now in stock.',
    image: '/assets/hero/hero-iphone.svg',
    ctaLabel: 'Buy Now',
    linkUrl: '/product/apple-iphone-16-pro-max',
    accent: '#1f2937',
    priority: 2,
    active: true,
  },
  {
    id: 'bnr-3',
    badge: 'Flash Sale',
    title: 'Deals up to 30% off',
    subtitle: 'Power banks, earbuds and wearables at their lowest prices this season.',
    image: '/assets/hero/hero-deals.svg',
    ctaLabel: 'View Deals',
    linkUrl: '/deals',
    accent: '#7c3aed',
    priority: 3,
    active: true,
  },
]
