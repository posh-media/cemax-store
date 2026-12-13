import type { Brand } from '@/types'

export const brands: Brand[] = [
  { id: 'apple', slug: 'apple', name: 'Apple', priority: 1, active: true },
  { id: 'samsung', slug: 'samsung', name: 'Samsung', priority: 2, active: true },
  { id: 'tecno', slug: 'tecno', name: 'Tecno', priority: 3, active: true },
  { id: 'infinix', slug: 'infinix', name: 'Infinix', priority: 4, active: true },
  { id: 'xiaomi', slug: 'xiaomi', name: 'Xiaomi', priority: 5, active: true },
  { id: 'itel', slug: 'itel', name: 'itel', priority: 6, active: true },
  { id: 'oraimo', slug: 'oraimo', name: 'Oraimo', priority: 7, active: true },
  { id: 'anker', slug: 'anker', name: 'Anker', priority: 8, active: true },
  { id: 'jbl', slug: 'jbl', name: 'JBL', priority: 9, active: true },
  { id: 'sony', slug: 'sony', name: 'Sony', priority: 10, active: true },
  { id: 'hp', slug: 'hp', name: 'HP', priority: 11, active: true },
  { id: 'lenovo', slug: 'lenovo', name: 'Lenovo', priority: 12, active: true },
  { id: 'asus', slug: 'asus', name: 'ASUS', priority: 13, active: true },
  { id: 'microsoft', slug: 'microsoft', name: 'Microsoft', priority: 14, active: true },
  { id: 'nintendo', slug: 'nintendo', name: 'Nintendo', priority: 15, active: true },
  { id: 'logitech', slug: 'logitech', name: 'Logitech', priority: 16, active: true },
  { id: 'canon', slug: 'canon', name: 'Canon', priority: 17, active: true },
  { id: 'dji', slug: 'dji', name: 'DJI', priority: 18, active: true },
  { id: 'gopro', slug: 'gopro', name: 'GoPro', priority: 19, active: true },
  { id: 'amazon', slug: 'amazon', name: 'Amazon', priority: 20, active: true },
  { id: 'google', slug: 'google', name: 'Google', priority: 21, active: true },
  { id: 'tp-link', slug: 'tp-link', name: 'TP-Link', priority: 22, active: true },
  { id: 'sandisk', slug: 'sandisk', name: 'SanDisk', priority: 23, active: true },
  { id: 'spigen', slug: 'spigen', name: 'Spigen', priority: 24, active: true },
  { id: 'baseus', slug: 'baseus', name: 'Baseus', priority: 25, active: true },
  { id: 'amazfit', slug: 'amazfit', name: 'Amazfit', priority: 26, active: true },
]

export const brandName = (id: string | undefined) =>
  brands.find((brand) => brand.id === id)?.name ?? ''
