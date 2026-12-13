import { collection, mutate, respond } from '@/services/db'
import { generateId } from '@/lib/order-number'
import type { Review } from '@/types'

export const reviewsService = {
  listByProduct(productId: string): Promise<Review[]> {
    return respond(
      collection('reviews')
        .filter((review) => review.productId === productId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  },

  add(input: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
    const review: Review = { ...input, id: generateId('rev'), createdAt: new Date().toISOString() }
    mutate((db) => {
      db.reviews.unshift(review)
      // Re-aggregate the product's rating + count so cards stay truthful.
      const product = db.products.find((entry) => entry.id === input.productId)
      if (product) {
        const all = db.reviews.filter((entry) => entry.productId === input.productId)
        product.reviewCount = all.length
        product.rating = Math.round((all.reduce((sum, r) => sum + r.rating, 0) / all.length) * 10) / 10
      }
    })
    return respond({ ...review })
  },
}
