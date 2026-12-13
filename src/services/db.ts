import { products } from '@/data/products'
import { categories } from '@/data/categories'
import { brands } from '@/data/brands'
import { orders } from '@/data/orders'
import { users } from '@/data/users'
import { coupons } from '@/data/coupons'
import { banners } from '@/data/banners'
import { reviews } from '@/data/reviews'
import { appSettings } from '@/data/settings'
import type {
  AppSettings,
  Banner,
  Brand,
  Category,
  Coupon,
  Order,
  Product,
  Review,
  User,
} from '@/types'

/**
 * The mock database: every collection lives in one localStorage document so
 * admin edits are visible to the storefront instantly (and across tabs).
 *
 * To go live, replace the read/write helpers below with Firestore calls —
 * collection names and document shapes already match the plan in
 * docs/FIREBASE_MIGRATION.md. Nothing outside `src/services/` knows this
 * file exists.
 */
export interface Database {
  products: Product[]
  categories: Category[]
  brands: Brand[]
  orders: Order[]
  users: User[]
  coupons: Coupon[]
  banners: Banner[]
  reviews: Review[]
  settings: AppSettings
}

export type DbCollection = keyof Omit<Database, 'settings'>

const DB_KEY = 'cemax:db:v1'

function seed(): Database {
  return {
    products: structuredClone(products),
    categories: structuredClone(categories),
    brands: structuredClone(brands),
    orders: structuredClone(orders),
    users: structuredClone(users),
    coupons: structuredClone(coupons),
    banners: structuredClone(banners),
    reviews: structuredClone(reviews),
    settings: structuredClone(appSettings),
  }
}

let cache: Database | null = null
const listeners = new Set<() => void>()

function load(): Database {
  if (cache) return cache
  try {
    const raw = window.localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Database
      // Merge onto the seed so newly added fields/collections get defaults.
      cache = { ...seed(), ...parsed }
      return cache
    }
  } catch {
    // Corrupt or unavailable storage — fall through to a fresh seed.
  }
  cache = seed()
  persist()
  return cache
}

function persist() {
  try {
    window.localStorage.setItem(DB_KEY, JSON.stringify(cache))
  } catch {
    // Storage full or unavailable — keep serving the in-memory copy.
  }
}

function notify() {
  for (const listener of listeners) listener()
}

/** Read a collection. Returns a live reference — use `mutate` for writes. */
export function collection<K extends DbCollection>(name: K): Database[K] {
  return load()[name]
}

export function getSettings(): AppSettings {
  return load().settings
}

/** Apply a mutation and persist + publish the change. */
export function mutate(fn: (db: Database) => void): void {
  const db = load()
  fn(db)
  persist()
  notify()
}

export function updateSettings(next: Partial<AppSettings>): void {
  mutate((db) => {
    db.settings = { ...db.settings, ...next }
  })
}

/** Subscribe to any db change (admin edits, order placement, other tabs). */
export function onDbChange(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === DB_KEY) {
      cache = null
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/** Wipe the db and reseed — used by tests and Admin → Settings "Reset demo". */
export function resetDb(): void {
  cache = seed()
  persist()
  notify()
}

/** Drop persisted state entirely (next access reseeds). For tests. */
export function clearDbCache(): void {
  cache = null
  try {
    window.localStorage.removeItem(DB_KEY)
  } catch {
    // noop
  }
}

/** Simulated network latency so the UI exercises real loading states. */
export const respond = <T>(value: T, ms = 90): Promise<T> =>
  new Promise((resolve) => window.setTimeout(() => resolve(value), ms))
