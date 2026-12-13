import { collection, mutate, respond } from '@/services/db'
import type { Product, ProductStatus } from '@/types'

/**
 * Product repository. Every method is async so a Firestore-backed
 * implementation can be swapped in without touching callers.
 */

const published = () => collection('products').filter((product) => product.status === 'published')

export const productsService = {
  list(): Promise<Product[]> {
    return respond(published().map((product) => ({ ...product })))
  },

  /** Admin view — includes drafts. */
  listAll(): Promise<Product[]> {
    return respond(collection('products').map((product) => ({ ...product })))
  },

  getById(id: string): Promise<Product | null> {
    return respond(collection('products').find((product) => product.id === id) ?? null)
  },

  getBySlug(slug: string): Promise<Product | null> {
    return respond(
      published().find((product) => product.slug === slug) ?? null,
    )
  },

  getByIds(ids: string[]): Promise<Product[]> {
    const wanted = new Set(ids)
    return respond(collection('products').filter((product) => wanted.has(product.id)))
  },

  getRelated(product: Product, limit = 6): Promise<Product[]> {
    const tags = new Set(product.tags ?? [])
    return respond(
      published()
        .filter((candidate) => candidate.id !== product.id)
        .map((candidate) => ({
          candidate,
          score:
            (candidate.categoryId === product.categoryId ? 3 : 0) +
            (candidate.brandId === product.brandId ? 2 : 0) +
            (candidate.tags ?? []).filter((tag) => tags.has(tag)).length +
            (candidate.reviewCount ?? 0) / 1000,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(({ candidate }) => candidate),
    )
  },

  countByCategory(): Promise<Record<string, number>> {
    return respond(
      published().reduce<Record<string, number>>(
        (counts, product) => ({
          ...counts,
          [product.categoryId]: (counts[product.categoryId] ?? 0) + 1,
        }),
        {},
      ),
    )
  },

  // ------------------------------------------------------------- admin ops
  create(input: Omit<Product, 'id' | 'createdAt'>): Promise<Product> {
    const product: Product = {
      ...input,
      id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    }
    mutate((db) => {
      db.products.unshift(product)
    })
    return respond({ ...product })
  },

  update(id: string, patch: Partial<Product>): Promise<Product | null> {
    let updated: Product | null = null
    mutate((db) => {
      const index = db.products.findIndex((product) => product.id === id)
      if (index === -1) return
      db.products[index] = {
        ...db.products[index]!,
        ...patch,
        id,
        updatedAt: new Date().toISOString(),
      }
      updated = db.products[index]!
    })
    return respond(updated)
  },

  remove(id: string): Promise<void> {
    mutate((db) => {
      db.products = db.products.filter((product) => product.id !== id)
    })
    return respond(undefined)
  },

  setStatus(id: string, status: ProductStatus) {
    return productsService.update(id, { status })
  },
}
