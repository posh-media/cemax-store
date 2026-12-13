# Cemax — Cyrilstopher Emax Stores

A complete e-commerce MVP for **Cemax** ([cemax.store](https://cemax.store)),
a Nigerian general-merchandise store selling phones, gadgets and electronics.
Storefront + in-app admin dashboard (`/admin`), running fully on realistic
mock data persisted to localStorage — architected so Firebase (Auth,
Firestore, Storage) and bachs.io payments can be plugged in later by
swapping the service layer only.

**Stack:** React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 ·
React Router 7 · Vitest + React Testing Library · Playwright

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

The app seeds itself into localStorage on first load — 10 categories, ~50
products, brands, customers, orders in every status, coupons, banners and
reviews. Use **Reset demo data** (Admin → Settings) or clear
`localStorage` key `cemax:db:v1` to reseed.

## Credentials

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@cemax.store` | `CemaxAdmin123!` |
| Customer | `ada@example.com` | `Customer123!` |

Sign-in screens also show these. New sign-ups create `customer` accounts.
Passwords are stored in plain text **by design for the mock** — Firebase
Auth replaces this when going live (see `docs/FIREBASE_MIGRATION.md`).

Promo codes worth trying: `FLASH15` (15% off), `WELCOME5K` (₦5,000 off).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | `tsc -b` |
| `npm test` | Vitest unit/component tests (47) |
| `npx playwright test` | E2E suite (13 tests, auto-starts dev server) |
| `npm run images:generate` | Regenerate placeholder SVGs in `public/assets/` |

## Project structure

```
src/
├── admin/              # /admin dashboard — login gate, shell, 9 modules
│   └── pages/          # Dashboard, Products, Categories, Brands, Orders,
│                       # Customers, Coupons, Banners, Settings
├── components/         # layout (Header, Footer, CartDrawer), product cards,
│                       # ui primitives (Modal, Rating, states, steppers)
├── context/            # AuthProvider, CartProvider, WishlistProvider, Toast
├── data/               # Seed data (products, categories, users, orders…)
├── hooks/              # useAsync, usePageMeta, useCountdown
├── lib/                # Pure domain code — money, coupons, delivery fees,
│                       # order numbers/timeline, cart math, filters,
│                       # checkout validation, Nigerian states + LGAs
├── pages/              # Storefront pages (home, shop, product, cart,
│                       # checkout, payment, confirmation, account, static…)
├── services/           # Data-access layer — the ONLY place that touches
│   ├── db.ts           #   storage. Mock today → Firestore later.
│   └── payment/        # PaymentProvider interface, MockBachsProvider,
│                       # bachs.io stub (VITE_BACHS_PUBLIC_KEY)
└── types/              # Domain types (Product, Order, User, Coupon…)

e2e/                    # Playwright specs (storefront, admin, mobile)
tests/                  # Vitest unit + component tests
docs/                   # ANALYSIS.md, FIREBASE_MIGRATION.md
public/assets/          # Generated SVG placeholders
scripts/                # generate-placeholders.mjs
```

## Features

**Storefront** — homepage (hero carousel, category tiles, trending, deals
banner, trust badges, newsletter), shop with search/category/brand/price
filters + sorting + pagination, product pages (gallery, variants with price
deltas, stock status, specs, reviews, related products), cart drawer + page
(promo codes, delivery estimate), checkout (guest or signed-in, Nigerian
states/LGAs, delivery methods, pay online or pay-on-delivery), order
confirmation + tracking, account (profile, addresses, order history,
wishlist), flash-sale deals page with countdown, static pages, floating
WhatsApp button.

**Admin (`/admin`)** — protected sign-in, dashboard (revenue, orders, low
stock, top products), product CRUD with variants/pricing/flags/image upload
(mock), categories, brands, order management with enforced status
transitions (`pending → paid → processing → shipped → delivered`, plus
cancelled/refunded), customers, coupons, homepage banner management,
store settings. Every admin change reflects on the storefront instantly —
they share the same mock database.

**Payments** — `PaymentProvider` interface with `initializePayment` /
`verifyPayment` / `handleWebhook`. The `MockBachsProvider` simulates a
gateway page (`/pay/mock/:reference`) with card/bank-transfer success,
failure and cancel paths, so the full checkout→order lifecycle is testable
end-to-end. Set `VITE_BACHS_PUBLIC_KEY` (see `.env.example`) and implement
`src/services/payment/bachs.ts` to go live.

## Testing

- **47 unit/component tests** — domain math (cart, coupons, delivery,
  checkout validation, filters), services (auth, orders incl. stock
  reservation + status transitions, products, coupons), `ProductCard`.
- **13 Playwright E2E tests** — browse/search/filter/sort, variant + cart,
  promo codes, guest checkout through the mock gateway (success, failure,
  cancel), POD checkout, order history + tracking, sign-up/wishlist/sign-out,
  admin gate, admin product create→storefront, order-status transitions,
  coupon + banner management, mobile viewports.

## Deploy

Any static host works (Vercel, Netlify, Firebase Hosting):

```bash
npm run build   # → dist/
```

It's an SPA — configure the host to rewrite all routes to `/index.html`
(e.g. Vercel: `"rewrites": [{ "source": "/(.*)", "destination": "/" }]`).

## Going live

- **Firebase** — collections, security rules and the file-by-file swap guide
  are in `docs/FIREBASE_MIGRATION.md`.
- **bachs.io** — implement `src/services/payment/bachs.ts` behind the
  existing `PaymentProvider` interface; secret keys go to a backend, never
  `VITE_*`.
- **Reference** — `docs/ANALYSIS.md` documents what was reused and improved
  from the Squar2Cart reference project.
