# Firebase migration plan

Cemax runs entirely on a localStorage-backed mock database
(`src/services/db.ts`). The app is structured so going live on Firebase means
swapping **service-layer internals only** — no page, component, context, or
route changes. This doc describes the target collections, document shapes,
security-rule suggestions, and exactly which files to change.

## Collections ↔ mock collections

Every `DbCollection` in `src/services/db.ts` maps 1:1 onto a Firestore
collection. Document IDs already match (`products[].id`, `orders[].id`, …).

| localStorage key | Firestore collection | Document shape (source of truth) |
| --- | --- | --- |
| `products` | `products/{productId}` | `Product` — `src/types/product.ts` |
| `categories` | `categories/{categoryId}` | `Category` |
| `brands` | `brands/{brandId}` | `Brand` |
| `orders` | `orders/{orderId}` | `Order` — `src/types/order.ts` |
| `users` | `users/{uid}` | `User` (drop `password` — Firebase Auth owns credentials) |
| `coupons` | `coupons/{code}` | `Coupon` |
| `banners` | `banners/{bannerId}` | `Banner` |
| `reviews` | `reviews/{reviewId}` (or `products/{id}/reviews/{reviewId}`) | `Review` |
| `settings` | `settings/store` (singleton doc) | `AppSettings` |

Notes on shape changes when going live:

- **Money stays integer Naira** everywhere; `toKobo` only at the payment
  boundary (already enforced).
- **Dates** are ISO strings today; store Firestore `Timestamp`s and convert at
  the service boundary (`toDate()`/`Timestamp.fromDate()`).
- **`users[].password` never migrates** — Firebase Auth replaces the mock
  sign-in entirely. Keep only profile fields (`name`, `email`, `phone`,
  `role`, `addresses`, `wishlist`, `createdAt`).
- **Uploaded product images** are `data:` URLs or `/assets/*` paths today;
  move to Cloud Storage and store download URLs in `product.images[]`.

## Security rules (suggested)

```txt
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }
    function isAdmin() {
      return signedIn()
        && get(/databases/$(db)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    match /products/{id}   { allow read: if true; allow write: if isAdmin(); }
    match /categories/{id} { allow read: if true; allow write: if isAdmin(); }
    match /brands/{id}     { allow read: if true; allow write: if isAdmin(); }
    match /coupons/{id}    { allow read: if isAdmin(); allow write: if isAdmin(); }
    match /banners/{id}    { allow read: if true; allow write: if isAdmin(); }
    match /settings/{id}   { allow read: if true; allow write: if isAdmin(); }

    match /reviews/{id} {
      allow read: if true;
      allow create: if signedIn();
      allow update, delete: if isAdmin() || request.auth.uid == resource.data.userId;
    }

    match /users/{uid} {
      allow read, update: if isAdmin() || request.auth.uid == uid;
      allow create: if request.auth.uid == uid;
      // role is privileged — enforce via a backend callable, not client writes
      allow delete: if isAdmin();
    }

    match /orders/{id} {
      // Orders are created through a backend (Cloud Function / REST route)
      // that re-prices server-side — never trust client totals.
      allow create: if false;
      allow read: if isAdmin()
        || (signedIn() && resource.data.userId == request.auth.uid);
      allow update, delete: if isAdmin();
    }
  }
}
```

Storage rules: `products/{file}` — public read, admin-only write
(prefer a signed upload function like Squar2Cart's `adminUploadImage`).

## File-by-file swap guide

Set the `VITE_FIREBASE_*` env vars (see `.env.example`), install `firebase`,
then touch only these files:

1. **New: `src/firebase/client.ts`** — lazy-initialized app + `auth`, `db`,
   `storage` singletons behind `isFirebaseConfigured()` (same pattern as
   Squar2Cart's `src/firebase/`).
2. **`src/services/db.ts`** — keep the `Database` interface. Replace
   `collection()`/`mutate()`/`getSettings()` internals with Firestore
   reads/writes, or better: keep `db.ts` as the mock fallback and add a
   `firestore/` implementation each service delegates to when configured
   (Squar2Cart pattern: `productService` → `catalog.service.ts`).
3. **`src/services/auth.service.ts`** — replace mock sign-in/sign-up with
   `signInWithEmailAndPassword`/`createUserWithEmailAndPassword` +
   `onAuthStateChanged`; write the profile doc (`ensureUserProfile`) on
   sign-in. `PublicUser`/`role` already match.
4. **`src/services/orders.service.ts`** — order creation should move to a
   backend callable (server re-pricing, coupon burn, idempotent stock
   decrement — mirror Squar2Cart's `createOrder` + `finalizeSuccessfulPayment`
   functions). Client-side `updateStatus`/`updateNote` become admin-gated
   writes.
5. **`src/services/payment/bachs.ts`** — implement the stubbed
   `initializePayment`/`verifyPayment` against bachs.io's API; verification
   and webhooks must run server-side (never trust the client callback alone).
6. **`src/services/uploads.service.ts`** — swap the mock "upload" for
   `uploadBytes` to Cloud Storage + `getDownloadURL` (or a signed callable).
7. **`src/context/AuthProvider.tsx`** — subscribe to `onAuthStateChanged`
   instead of the mock session token.

Everything else — pages, admin UI, cart/wishlist logic, checkout validation,
domain libs — is storage-agnostic and needs no changes.

## Order of operations (suggested)

1. `npm i firebase`, add env vars, add `src/firebase/client.ts`.
2. Swap `auth.service.ts` + `AuthProvider` first (admin gating depends on it).
3. Write a seed script (`scripts/seed-firestore.mjs`) pushing
   `src/data/*.ts` into the collections above with `create-only` semantics.
4. Swap read-only services (`products`, `catalog`) — storefront works live.
5. Move order creation + payment init/verify to backend functions; keep
   `MockBachsProvider` for local dev.
6. Swap remaining admin services, uploads, reviews.
