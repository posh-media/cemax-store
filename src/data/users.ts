import type { User } from '@/types'

/**
 * Seed accounts. `password` exists ONLY because this MVP has no backend —
 * it is mocked auth, never production practice. Firebase Auth replaces this
 * entirely (see docs/FIREBASE_MIGRATION.md).
 *
 *   Admin    → admin@cemax.store / CemaxAdmin123!
 *   Customer → ada@example.com   / Customer123!
 */
export const users: User[] = [
  {
    id: 'u-admin',
    email: 'admin@cemax.store',
    displayName: 'Cemax Admin',
    phone: '08037000001',
    password: 'CemaxAdmin123!',
    role: 'admin',
    status: 'active',
    createdAt: '2026-01-05T09:00:00+01:00',
  },
  {
    id: 'u-ada',
    email: 'ada@example.com',
    displayName: 'Adaeze Okafor',
    phone: '08031234567',
    password: 'Customer123!',
    role: 'customer',
    status: 'active',
    addresses: [
      {
        id: 'addr-1',
        label: 'Home',
        fullName: 'Adaeze Okafor',
        phone: '08031234567',
        line1: '14B Adeola Odeku Street',
        line2: 'Victoria Island',
        city: 'Lagos',
        state: 'Lagos',
        lga: 'Eti-Osa',
        isDefault: true,
      },
    ],
    createdAt: '2026-03-14T11:30:00+01:00',
  },
  {
    id: 'u-emeka',
    email: 'emeka@example.com',
    displayName: 'Emeka Nwosu',
    phone: '08059876543',
    password: 'Customer123!',
    role: 'customer',
    status: 'active',
    addresses: [
      {
        id: 'addr-2',
        label: 'Office',
        fullName: 'Emeka Nwosu',
        phone: '08059876543',
        line1: 'Plot 5, Trans-Amadi Industrial Layout',
        city: 'Port Harcourt',
        state: 'Rivers',
        lga: 'Port Harcourt',
        isDefault: true,
      },
    ],
    createdAt: '2026-05-02T16:45:00+01:00',
  },
  {
    id: 'u-fatima',
    email: 'fatima@example.com',
    displayName: 'Fatima Bello',
    phone: '07063332221',
    password: 'Customer123!',
    role: 'customer',
    status: 'active',
    createdAt: '2026-08-21T10:15:00+01:00',
  },
]
