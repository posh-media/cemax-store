import { respond } from '@/services/db'

/**
 * Mock image upload: reads the picked file into a data URL that can be
 * stored on the product's `images` array directly. Firebase Storage will
 * replace this with a real upload returning a public URL
 * (docs/FIREBASE_MIGRATION.md).
 */
export const uploadsService = {
  uploadImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error('Choose an image file (PNG, JPG or WebP).'))
        return
      }
      if (file.size > 5 * 1024 * 1024) {
        reject(new Error('Image must be under 5MB.'))
        return
      }
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('Could not read that file.'))
      reader.readAsDataURL(file)
    })
  },

  listPlaceholders(): Promise<string[]> {
    // Product placeholder art committed under public/assets/products/.
    return respond(['/assets/products/custom-upload.svg'], 50)
  },
}
