import { collection, mutate, respond } from '@/services/db'
import { generateId } from '@/lib/order-number'
import { slugify } from '@/lib/format'
import type { Banner, Brand, Category } from '@/types'

/**
 * Catalog structure repository — categories, brands and homepage banners.
 * The storefront reads lists; admin CRUD writes through the same collections.
 */

export const catalogService = {
  categories: {
    list: () => respond([...collection('categories')]),
    listActive: () =>
      respond(
        collection('categories')
          .filter((category) => category.active !== false)
          .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)),
      ),
    create(input: Omit<Category, 'id' | 'slug'>) {
      const category: Category = {
        ...input,
        id: generateId('cat'),
        slug: slugify(input.name),
      }
      mutate((db) => {
        db.categories.push(category)
      })
      return respond({ ...category })
    },
    update(id: string, patch: Partial<Category>) {
      mutate((db) => {
        const index = db.categories.findIndex((category) => category.id === id)
        if (index !== -1) db.categories[index] = { ...db.categories[index]!, ...patch, id }
      })
      return respond(undefined)
    },
    remove(id: string) {
      mutate((db) => {
        db.categories = db.categories.filter((category) => category.id !== id)
      })
      return respond(undefined)
    },
  },

  brands: {
    list: () =>
      respond(
        collection('brands')
          .filter((brand) => brand.active !== false)
          .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)),
      ),
    listAll: () => respond([...collection('brands')]),
    create(input: Omit<Brand, 'id' | 'slug'>) {
      const brand: Brand = { ...input, id: generateId('br'), slug: slugify(input.name) }
      mutate((db) => {
        db.brands.push(brand)
      })
      return respond({ ...brand })
    },
    update(id: string, patch: Partial<Brand>) {
      mutate((db) => {
        const index = db.brands.findIndex((brand) => brand.id === id)
        if (index !== -1) db.brands[index] = { ...db.brands[index]!, ...patch, id }
      })
      return respond(undefined)
    },
    remove(id: string) {
      mutate((db) => {
        db.brands = db.brands.filter((brand) => brand.id !== id)
      })
      return respond(undefined)
    },
  },

  banners: {
    listActive: () =>
      respond(
        collection('banners')
          .filter((banner) => banner.active !== false)
          .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)),
      ),
    list: () =>
      respond(
        [...collection('banners')].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)),
      ),
    create(input: Omit<Banner, 'id'>) {
      const banner: Banner = { ...input, id: generateId('bnr') }
      mutate((db) => {
        db.banners.push(banner)
      })
      return respond({ ...banner })
    },
    update(id: string, patch: Partial<Banner>) {
      mutate((db) => {
        const index = db.banners.findIndex((banner) => banner.id === id)
        if (index !== -1) db.banners[index] = { ...db.banners[index]!, ...patch, id }
      })
      return respond(undefined)
    },
    remove(id: string) {
      mutate((db) => {
        db.banners = db.banners.filter((banner) => banner.id !== id)
      })
      return respond(undefined)
    },
  },
}
