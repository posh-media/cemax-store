/**
 * Small persistence abstraction. Cart, wishlist and session code depend on
 * this interface rather than `localStorage` directly, so the backing store
 * can be swapped in one place.
 */
export interface KeyValueStore {
  get<T>(key: string, fallback: T): T
  set<T>(key: string, value: T): void
  remove(key: string): void
}

function createBrowserStore(namespace: string): KeyValueStore {
  const memory = new Map<string, string>()
  const fullKey = (key: string) => `${namespace}:${key}`

  const read = (key: string): string | null => {
    try {
      return window.localStorage.getItem(fullKey(key))
    } catch {
      return memory.get(fullKey(key)) ?? null
    }
  }

  return {
    get<T>(key: string, fallback: T): T {
      const raw = read(key)
      if (raw === null) return fallback
      try {
        return JSON.parse(raw) as T
      } catch {
        return fallback
      }
    },
    set<T>(key: string, value: T) {
      const raw = JSON.stringify(value)
      try {
        window.localStorage.setItem(fullKey(key), raw)
      } catch {
        memory.set(fullKey(key), raw)
      }
    },
    remove(key: string) {
      try {
        window.localStorage.removeItem(fullKey(key))
      } catch {
        memory.delete(fullKey(key))
      }
    },
  }
}

export const appStore: KeyValueStore = createBrowserStore('cemax')

export const STORAGE_KEYS = {
  cart: 'cart',
  wishlist: 'wishlist',
  session: 'session',
  newsletter: 'newsletter',
} as const
