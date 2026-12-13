# Squar2Cart → Cemax: analysis

Cemax is a React + Vite e-commerce MVP (storefront + `/admin`) adapted from
`C:\dev\Squar2Cart`, a production React 19 + TypeScript + Vite + Firebase
storefront. Squar2Cart is a real Firebase app; Cemax runs entirely on a
localStorage-backed mock data layer, structured so Firebase and bachs.io can
be connected later by swapping service implementations only.

## What was studied

- `shared/` — framework-free domain code: order/payment/stock constants,
  coupon validation, delivery-fee math (per-state fees, method multiplier),
  order-number generation, timeline entries, document type shapes.
- `src/services/` — repository-style services (`productService`, `orderService`,
  admin module services) that hide the data source behind async interfaces.
- `src/context/` — cart/wishlist/toast/auth providers; cart logic kept pure in
  `src/lib/cart.ts` and persisted via a `KeyValueStore` abstraction.
- `src/lib/` — product filtering/sorting, checkout validation (Nigerian phone
  numbers), currency formatting.
- `src/admin/` — in-app admin gated by `RequireAdmin`, sidebar `AdminShell`,
  one page per module.
- `src/pages/` — storefront page composition (home sections, shop filters,
  checkout steps, order confirmation).

## Reused (adapted, not copied verbatim)

- **Domain math** — coupon validation/discount capping, delivery-fee model
  (per-state fees, express = 2×, pickup = 0), order-number format
  (`CEX-<date>-<random>`), stock-status derivation, order timeline entries,
  staff order-status transition map.
- **Architecture patterns** — async service interfaces so the data source can
  be swapped; cart as pure functions + React state + KV persistence;
  `useAsync` data hook; toast provider; lazy-loaded admin bundle; Tailwind v4
  `@theme` tokens (`rounded-control`, `shadow-card`, `container-page`, `field`).
- **Checkout validation** — Nigerian phone regex, email rules, state list.

## Improved / deliberately changed, and why

1. **A real local "database" instead of scattered mocks.**
   Squar2Cart's mock mode keeps products in a static file and orders in a
   separate localStorage key — admin edits can't reach the storefront. Cemax
   adds `src/services/db.ts`: versioned localStorage collections (products,
   categories, brands, orders, users, coupons, banners, reviews, settings)
   seeded once, mutated by admin services, and published to subscribers.
   Admin changes therefore appear on the storefront immediately — required
   by the spec — and the same collections map 1:1 onto Firestore later.
2. **Product variants.** Squar2Cart has none. Phones sell by storage/RAM and
   colour, so products carry `variantGroups` (e.g. Storage with per-option
   price deltas, Colour) and cart items key on `productId + variantKey`.
3. **First-class brands** — every product has a `brandId`; brands are filterable
   on the shop page and manageable in admin (Squar2Cart seeds a brands
   collection but the mock catalogue doesn't use it).
4. **Mock auth with roles.** Squar2Cart auth is Firebase-only (no-auth in mock
   mode). Cemax implements sign-up/sign-in/sign-out against the users
   collection with `admin`/`customer` roles so the full account + admin flows
   are testable today. Passwords are stored in plain text **by design for the
   mock** — flagged loudly in code and docs; Firebase Auth replaces this.
5. **bachs.io instead of Paystack.** Payment is behind a `PaymentProvider`
   interface (`initializePayment`/`verifyPayment`/`handleWebhook` stub). A
   `MockBachsProvider` renders a simulated gateway page
   (`/pay/mock/:reference`) with success/failure/cancel outcomes; the real
   provider is a stub behind the same interface.
6. **Reviews as data** — seeded per product, writable from the product page,
   and product rating/reviewCount re-aggregated on write.
7. **Trimmed admin scope** — 9 modules matching the spec (dashboard, products,
   categories, brands, orders, customers, coupons, banners, settings).
   Squar2Cart's ads ledger, notifications feed, audit log, analytics and
   integrations pages are omitted as out of MVP scope.
8. **Two order types collapsed** — Squar2Cart has both a rich `OrderDocument`
   and a thinner mock `Order`. Cemax keeps a single canonical `Order` shape
   (a trimmed `OrderDocument` with plain ISO strings) for both storefront and
   admin.

## Same stack, same conventions

React 19 + TypeScript (strict, `verbatimModuleSyntax`) + Vite + Tailwind v4 +
React Router 7 + lucide-react. Prices are integer Naira (`formatNaira`);
`toKobo` only at the payment boundary. No pill buttons.
