import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getSettings } from '@/services/db'

function Static({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  usePageMeta(title)
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink/85 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_p]:text-muted [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_ul]:text-muted">
        {children}
      </div>
    </div>
  )
}

export function AboutPage() {
  return (
    <Static
      title="About Cemax"
      intro="Cyrilstopher Emax Stores — phones, gadgets and electronics Nigerians can trust."
    >
      <section>
        <p>
          Cemax (cemax.store) is the online home of Cyrilstopher Emax Stores, a general
          merchandise retailer based in Computer Village, Ikeja — the heart of Nigeria&apos;s tech
          trade. We started with one promise: genuine products, honest prices, and delivery that
          actually arrives.
        </p>
        <p>
          Today we stock smartphones, laptops, audio, wearables, gaming gear and smart-home
          devices from the brands Nigerians ask for by name — Apple, Samsung, Tecno, Infinix,
          Xiaomi, Oraimo, Anker and more. Every unit is sourced through authorised channels and
          checked before it ships.
        </p>
      </section>
      <section>
        <h2>Why shop with us</h2>
        <ul>
          <li>100% genuine, sealed products with warranty</li>
          <li>Nationwide delivery to all 36 states + FCT</li>
          <li>Pay online securely or on delivery</li>
          <li>7-day returns if anything arrives faulty</li>
          <li>Real humans on WhatsApp when you need help</li>
        </ul>
      </section>
    </Static>
  )
}

export function ContactPage() {
  const settings = getSettings()
  const whatsapp = `https://wa.me/${settings.whatsappNumber ?? '2348037000001'}`
  return (
    <Static title="Contact us" intro="We reply fast — usually within the hour during business hours (Mon–Sat, 9am–6pm WAT).">
      <div className="grid gap-3 sm:grid-cols-2">
        <a href={`tel:${settings.supportPhone.replace(/\s/g, '')}`} className="card flex items-center gap-3 p-4 hover:shadow-pop">
          <span className="grid size-10 place-items-center rounded-full bg-tint text-brand"><Phone className="size-5" aria-hidden /></span>
          <span><span className="block text-sm font-bold">Call us</span><span className="text-sm text-muted">{settings.supportPhone}</span></span>
        </a>
        <a href={whatsapp} target="_blank" rel="noreferrer" className="card flex items-center gap-3 p-4 hover:shadow-pop">
          <span className="grid size-10 place-items-center rounded-full bg-[#25d366]/10 text-[#128c4b]"><MessageCircle className="size-5" aria-hidden /></span>
          <span><span className="block text-sm font-bold">WhatsApp</span><span className="text-sm text-muted">Chat with us now</span></span>
        </a>
        <a href={`mailto:${settings.supportEmail}`} className="card flex items-center gap-3 p-4 hover:shadow-pop">
          <span className="grid size-10 place-items-center rounded-full bg-tint text-brand"><Mail className="size-5" aria-hidden /></span>
          <span><span className="block text-sm font-bold">Email</span><span className="text-sm text-muted">{settings.supportEmail}</span></span>
        </a>
        <div className="card flex items-center gap-3 p-4">
          <span className="grid size-10 place-items-center rounded-full bg-tint text-brand"><MapPin className="size-5" aria-hidden /></span>
          <span><span className="block text-sm font-bold">Visit the store</span><span className="text-sm text-muted">{settings.pickup.address}</span></span>
        </div>
      </div>
    </Static>
  )
}

export function HelpPage() {
  const faqs = [
    {
      q: 'How long does delivery take?',
      a: 'Lagos: 1–2 working days. Other state capitals: 2–5 working days. Remote areas may take a little longer — your confirmation email shows the estimate.',
    },
    {
      q: 'Can I pay on delivery?',
      a: 'Yes — choose "Pay on delivery" at checkout. Online payment via bachs.io is also available and processes immediately.',
    },
    {
      q: 'Are your products genuine?',
      a: 'Every item is sourced through authorised channels, ships sealed, and carries the manufacturer\'s warranty where applicable.',
    },
    {
      q: 'How do I track my order?',
      a: 'Use the Track order page with your order number and email, or sign in and open Account → My orders for a live timeline.',
    },
    {
      q: 'Can I change or cancel my order?',
      a: 'If it hasn\'t shipped, message us on WhatsApp or call — we\'ll help. Shipped orders can be returned under our 7-day policy.',
    },
    {
      q: 'Do you offer warranty?',
      a: 'Yes — manufacturer warranty applies where the brand offers one, plus our own 7-day dead-on-arrival guarantee.',
    },
  ]
  return (
    <Static title="Help &amp; FAQ" intro="Quick answers to the questions we hear most.">
      <div className="space-y-3">
        {faqs.map((faq) => (
          <details key={faq.q} className="card group p-4 open:bg-canvas/50">
            <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold text-ink">
              {faq.q}
              <span className="text-brand transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm text-muted">{faq.a}</p>
          </details>
        ))}
      </div>
    </Static>
  )
}

export function ShippingPage() {
  return (
    <Static title="Shipping & returns" intro="How your order gets to you — and how to send it back if needed.">
      <section>
        <h2>Delivery times &amp; fees</h2>
        <ul>
          <li>Lagos — ₦2,500, typically 1–2 working days</li>
          <li>Abuja (FCT) — ₦3,000, typically 1–3 working days</li>
          <li>Ogun, Oyo, Osun, Ondo, Ekiti — ₦3,000–3,500</li>
          <li>All other states — ₦4,500, typically 3–5 working days</li>
          <li>Express delivery — double the standard fee, fastest available dispatch</li>
          <li>Store pickup — free at our Ikeja store, ready within 24 hours</li>
        </ul>
      </section>
      <section>
        <h2>Returns</h2>
        <p>
          Changed your mind or something arrived faulty? You have 7 days from delivery to request
          a return. Items must be unused, in original packaging, with all accessories. We inspect,
          then refund to your original payment method within 3–5 working days.
        </p>
        <p>
          Dead-on-arrival items are replaced or refunded immediately — no arguments. Open the
          package on camera where possible; it speeds up claims.
        </p>
      </section>
    </Static>
  )
}

export function PrivacyPage() {
  return (
    <Static title="Privacy policy" intro={`Last updated: December 2026`}>
      <section>
        <h2>What we collect</h2>
        <p>
          We collect the details needed to fulfil your order: name, phone number, email, delivery
          address and order history. If you create an account we also keep your saved addresses
          and wishlist.
        </p>
      </section>
      <section>
        <h2>How we use it</h2>
        <ul>
          <li>Processing and delivering your orders</li>
          <li>Order updates and customer support</li>
          <li>Deals and newsletters — only if you subscribe, unsubscribe anytime</li>
        </ul>
      </section>
      <section>
        <h2>What we never do</h2>
        <p>
          We never sell your data. Payment details are handled by our payment processor (bachs.io)
          and never touch our servers. We share your address only with the delivery partner
          fulfilling your order.
        </p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          Email privacy@cemax.store to view, correct or delete the data we hold about you.
        </p>
      </section>
    </Static>
  )
}

export function TermsPage() {
  return (
    <Static title="Terms &amp; conditions" intro="The short, honest version.">
      <section>
        <h2>Orders &amp; pricing</h2>
        <p>
          Prices are in Nigerian Naira and include VAT where applicable. An order is confirmed
          when payment succeeds (or when placed for pay-on-delivery). If we can't fulfil an order
          we refund in full, fast.
        </p>
      </section>
      <section>
        <h2>Products &amp; warranty</h2>
        <p>
          We sell genuine products only. Warranty follows the manufacturer's Nigerian terms;
          defects on arrival are covered by our 7-day guarantee.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Don't misuse the store — fraudulent orders, chargeback abuse or attempts to interfere
          with the site lead to cancellation and, where needed, reports to the authorities.
        </p>
      </section>
    </Static>
  )
}
