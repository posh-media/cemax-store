import { Mail, MapPin, Music2, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import type { AppSettings, Category } from '@/types'

// lucide-react 1.x removed brand icons — small inline SVGs instead.
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V5a17 17 0 0 0-2-.1c-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7z" />
  </svg>
)
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
  </svg>
)
const XIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M4 4l7.2 9.3L4.4 20h2.3l5.4-5.4L16.5 20H20l-7.5-9.7L19.4 4h-2.3l-4.9 4.9L8 4z" />
  </svg>
)

export function Footer({
  categories,
  settings,
}: {
  categories: Category[]
  settings: AppSettings | null
}) {
  const social = settings?.social
  return (
    <footer className="mt-16 bg-ink text-white/80">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo dark />
          <p className="max-w-xs text-sm leading-relaxed">
            {settings?.storeName ?? 'Cyrilstopher Emax Stores'} — genuine phones, gadgets and
            electronics at honest Naira prices. Delivered across Nigeria.
          </p>
          <div className="flex items-center gap-2">
            {social?.facebook && (
              <a href={social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-brand">
                <FacebookIcon />
              </a>
            )}
            {social?.instagram && (
              <a href={social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-brand">
                <InstagramIcon />
              </a>
            )}
            {social?.x && (
              <a href={social.x} target="_blank" rel="noreferrer" aria-label="X (Twitter)" className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-brand">
                <XIcon />
              </a>
            )}
            {social?.tiktok && (
              <a href={social.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-brand">
                <Music2 className="size-4" aria-hidden />
              </a>
            )}
          </div>
        </div>

        <nav aria-label="Shop">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Shop</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="hover:text-white">All products</Link></li>
            <li><Link to="/deals" className="hover:text-white">Deals &amp; flash sale</Link></li>
            {categories.slice(0, 5).map((category) => (
              <li key={category.id}>
                <Link to={`/shop?category=${category.id}`} className="hover:text-white">
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Customer service">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Support</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/account" className="hover:text-white">My account</Link></li>
            <li><Link to="/track-order" className="hover:text-white">Track my order</Link></li>
            <li><Link to="/help" className="hover:text-white">Help &amp; FAQ</Link></li>
            <li><Link to="/shipping" className="hover:text-white">Shipping &amp; returns</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact us</Link></li>
          </ul>
        </nav>

        <nav aria-label="Company">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Company</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/about" className="hover:text-white">About Cemax</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms &amp; conditions</Link></li>
          </ul>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>12A Otigba Street, Computer Village, Ikeja, Lagos</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-4 shrink-0" aria-hidden />
              <a href="tel:08037000001" className="hover:text-white">{settings?.supportPhone ?? '0803 700 0001'}</a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-4 shrink-0" aria-hidden />
              <a href={`mailto:${settings?.supportEmail ?? 'support@cemax.store'}`} className="hover:text-white">
                {settings?.supportEmail ?? 'support@cemax.store'}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10 py-4">
        <div className="container-page flex flex-col items-center justify-between gap-2 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} Cyrilstopher Emax Stores (cemax.store). All rights reserved.</p>
          <p>100% genuine products · Secure payments · Nationwide delivery</p>
        </div>
      </div>
    </footer>
  )
}
