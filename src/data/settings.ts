import type { AppSettings } from '@/types'
import { DEFAULT_DELIVERY_FEES } from '@/lib/delivery'

/** Seed `settings/app` — editable in Admin → Settings. */
export const appSettings: AppSettings = {
  storeName: 'Cyrilstopher Emax Stores',
  supportEmail: 'support@cemax.store',
  supportPhone: '0803 700 0001',
  whatsappNumber: '2348037000001',
  social: {
    facebook: 'https://facebook.com/cemaxstore',
    instagram: 'https://instagram.com/cemaxstore',
    x: 'https://x.com/cemaxstore',
    tiktok: 'https://tiktok.com/@cemaxstore',
  },
  deliveryFees: {
    defaultFee: DEFAULT_DELIVERY_FEES.defaultFee,
    byState: { ...DEFAULT_DELIVERY_FEES.byState },
    otherStatesFee: DEFAULT_DELIVERY_FEES.otherStatesFee,
  },
  pickup: {
    enabled: true,
    locationName: 'Cemax Store — Ikeja',
    address: '12A Otigba Street, Computer Village, Ikeja, Lagos',
    phone: '0803 700 0001',
    instructions: 'Bring your order number and a valid ID. Pickup is Mon–Sat, 9am–6pm.',
  },
  promoText: 'Free delivery on Lagos orders over ₦100,000 this December',
}
