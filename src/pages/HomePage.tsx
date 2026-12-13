import {
  ArrowRight,
  BadgePercent,
  BatteryCharging,
  Cable,
  Camera,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Headphones,
  Headset,
  House,
  Laptop,
  Mail,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Truck,
  Watch,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductGrid } from '@/components/product/ProductGrid'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useToast } from '@/context/toast-context'
import { appStore, STORAGE_KEYS } from '@/lib/storage'
import { catalogService } from '@/services/catalog.service'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import { cx } from '@/lib/format'
import type { Banner, Category, Product } from '@/types'

const ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Tablet,
  Laptop,
  Headphones,
  Watch,
  BatteryCharging,
  Cable,
  Gamepad2,
  House,
  Camera,
}

const CATEGORY_BLURBS: Record<string, string> = {
  smartphones: 'Flagship & budget phones',
  tablets: 'Work, school & play',
  laptops: 'Power for work & school',
  audio: 'Premium sound',
  wearables: 'Track. Achieve.',
  'power-chargers': 'Never run low',
  accessories: 'Designed for you',
  gaming: 'Level up',
  'smart-home': 'Smarter living',
  'cameras-drones': 'Create more',
}

const CURATED = [
  { title: 'Desk Setup Ideas', query: 'setup', image: '/assets/curated/curated-desk.svg', count: '14 ideas' },
  { title: 'Travel Tech Essentials', query: 'travel', image: '/assets/curated/curated-travel.svg', count: '9 ideas' },
  { title: 'Smart Home Starter', query: 'smart home', image: '/assets/curated/curated-smarthome.svg', count: '12 ideas' },
  { title: 'Gaming Gear', query: 'gaming', image: '/assets/curated/curated-gaming.svg', count: '18 ideas' },
  { title: 'Creator Kit', query: 'creator', image: '/assets/curated/curated-creator.svg', count: '8 ideas' },
]

function HeroCarousel({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0)
  const timer = useRef<number | null>(null)
  const count = banners.length

  const go = useCallback((next: number) => setIndex((next + count) % count), [count])

  useEffect(() => {
    if (count < 2) return
    timer.current = window.setInterval(() => setIndex((i) => (i + 1) % count), 6000)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [count])

  if (count === 0) return null
  const banner = banners[Math.min(index, count - 1)]!

  return (
    <section className="relative overflow-hidden rounded-2xl" aria-roledescription="carousel" aria-label="Featured">
      <div
        key={banner.id}
        className="grid min-h-[300px] animate-fade-in items-center gap-6 rounded-2xl p-6 sm:min-h-[340px] sm:p-10 lg:grid-cols-2"
        style={{
          background: `linear-gradient(115deg, #f9fafb 0%, #f4f5f7 52%, ${banner.accent ?? '#d92d20'} 52%, ${banner.accent ?? '#d92d20'} 100%)`,
        }}
      >
        <div className="max-w-md">
          {banner.badge && (
            <span className="mb-3 inline-block rounded-full bg-ink/5 px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink/70">
              {banner.badge}
            </span>
          )}
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl lg:text-[42px]">
            {banner.title}
          </h1>
          {banner.subtitle && <p className="mt-3 text-sm text-muted sm:text-base">{banner.subtitle}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link to={banner.linkUrl ?? '/shop'} className="btn-primary">
              {banner.ctaLabel ?? 'Shop now'} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link to="/shop" className="btn-outline">
              Browse collection
            </Link>
          </div>
          <p className="mt-5 flex items-center gap-4 text-xs font-medium text-muted">
            <span className="flex items-center gap-1"><Truck className="size-4 text-brand" aria-hidden /> Fast shipping</span>
            <span className="flex items-center gap-1"><ShieldCheck className="size-4 text-brand" aria-hidden /> 100% genuine</span>
            <span className="flex items-center gap-1"><RotateCcw className="size-4 text-brand" aria-hidden /> Easy returns</span>
          </p>
        </div>
        <div className="relative hidden justify-end lg:flex">
          <img
            src={banner.image}
            alt=""
            className="max-h-[300px] w-auto drop-shadow-2xl"
            loading="eager"
          />
        </div>
      </div>

      {count > 1 && (
        <div className="absolute bottom-4 right-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="grid size-8 place-items-center rounded-full bg-white/90 shadow-card hover:bg-white"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {banners.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={cx('h-2 rounded-full transition-all', i === index ? 'w-6 bg-ink' : 'w-2 bg-ink/30')}
            />
          ))}
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="grid size-8 place-items-center rounded-full bg-white/90 shadow-card hover:bg-white"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </section>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const notify = useToast()
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      notify({ message: 'Enter a valid email address.', tone: 'error' })
      return
    }
    const list = appStore.get<string[]>(STORAGE_KEYS.newsletter, [])
    if (!list.includes(email.trim())) appStore.set(STORAGE_KEYS.newsletter, [...list, email.trim()])
    setEmail('')
    notify({ message: 'Subscribed! Watch your inbox for Cemax deals.', tone: 'success' })
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor="newsletter-email">Email address</label>
      <input
        id="newsletter-email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Enter your email"
        className="field flex-1"
      />
      <button type="submit" className="btn-primary">Subscribe</button>
    </form>
  )
}

export default function HomePage() {
  usePageMeta()
  const [banners, setBanners] = useState<Banner[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[] | null>(null)

  useEffect(() => {
    const load = () => {
      catalogService.banners.listActive().then(setBanners)
      catalogService.categories.listActive().then(setCategories)
      productsService.list().then(setProducts)
    }
    load()
    return onDbChange(load)
  }, [])

  const trending = (products ?? []).filter((product) => product.trending).slice(0, 6)
  const bestSellers = (products ?? []).filter((product) => product.bestSeller).slice(0, 6)
  const deals = (products ?? [])
    .filter((product) => product.originalPrice && product.originalPrice > product.price)
    .sort((a, b) => (b.originalPrice! - b.price) / b.originalPrice! - (a.originalPrice! - a.price) / a.originalPrice!)
    .slice(0, 6)

  return (
    <div className="container-page space-y-10 pb-4 pt-4 sm:pt-6">
      <HeroCarousel banners={banners} />

      {/* Category tiles */}
      <section aria-label="Shop by category">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => {
            const Icon = ICONS[category.icon ?? ''] ?? Smartphone
            return (
              <Link
                key={category.id}
                to={`/shop?category=${category.id}`}
                className="card group flex items-center gap-3 p-4 hover:shadow-pop"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{category.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {CATEGORY_BLURBS[category.id] ?? 'Shop now'}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden />
              </Link>
            )
          })}
        </div>
      </section>

      {/* Trending */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-ink">Trending Products</h2>
          <Link to="/shop?sort=popular" className="text-sm font-semibold text-brand hover:underline">
            View all
          </Link>
        </div>
        <ProductGrid products={trending} loading={products === null} skeletonCount={6} />
      </section>

      {/* Trust badges */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Why shop with us">
        {[
          { icon: Truck, title: 'Nationwide Delivery', body: 'Fast delivery to all 36 states' },
          { icon: ShieldCheck, title: 'Secure Payments', body: '100% safe & secure checkout' },
          { icon: RotateCcw, title: '7-Day Returns', body: 'Hassle-free returns guaranteed' },
          { icon: Headset, title: 'Premium Support', body: 'Friendly help when you need it' },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="card flex items-center gap-3 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tint text-brand">
              <Icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-bold text-ink">{title}</span>
              <span className="block text-xs text-muted">{body}</span>
            </span>
          </div>
        ))}
      </section>

      {/* Curated ideas */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-ink">Ideas for Your Next Upgrade</h2>
          <Link to="/shop" className="text-sm font-semibold text-brand hover:underline">
            See more ideas
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CURATED.map((tile) => (
            <Link
              key={tile.title}
              to={`/shop?q=${encodeURIComponent(tile.query)}`}
              className="card group relative block overflow-hidden"
            >
              <img
                src={tile.image}
                alt={tile.title}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent p-3 pt-8">
                <span className="block text-sm font-bold text-white">{tile.title}</span>
                <span className="text-xs text-white/70">{tile.count}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      {bestSellers.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-ink">Best Sellers</h2>
            <Link to="/shop?sort=popular" className="text-sm font-semibold text-brand hover:underline">
              View all
            </Link>
          </div>
          <ProductGrid products={bestSellers} loading={products === null} skeletonCount={6} />
        </section>
      )}

      {/* Deals banner + newsletter */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white sm:p-8">
          <BadgePercent className="absolute -right-6 -top-6 size-40 text-white/10" aria-hidden />
          <h2 className="text-2xl font-extrabold">Exclusive Deals for You!</h2>
          <p className="mt-2 max-w-sm text-sm text-white/85">
            Save more on top-rated gadgets — handpicked just for you. Flash sale ends soon.
          </p>
          <Link to="/deals" className="mt-5 inline-flex h-11 items-center gap-2 rounded-control bg-white px-5 text-sm font-bold text-brand hover:bg-white/90">
            Shop deals <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="card flex flex-col justify-center p-6 sm:p-8">
          <h2 className="text-xl font-bold text-ink">Get the Latest Tech &amp; Deals</h2>
          <p className="mt-1 text-sm text-muted">
            Join our newsletter and never miss an update or price drop.
          </p>
          <div className="mt-4">
            <Newsletter />
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
            <Mail className="size-3.5" aria-hidden /> No spam — just deals worth opening.
          </p>
        </div>
      </section>

      {/* Hot deals strip */}
      {deals.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-ink">Hot Deals</h2>
            <Link to="/deals" className="text-sm font-semibold text-brand hover:underline">
              View all
            </Link>
          </div>
          <ProductGrid products={deals} loading={products === null} skeletonCount={6} />
        </section>
      )}
    </div>
  )
}
