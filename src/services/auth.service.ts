import { collection, mutate, respond } from '@/services/db'
import { appStore, STORAGE_KEYS } from '@/lib/storage'
import { generateId } from '@/lib/order-number'
import type { Address, PublicUser, User } from '@/types'

/**
 * Mock auth. Users live in the db `users` collection; a signed-in session is
 * a user id + token in localStorage. `password` fields exist ONLY because
 * there is no backend — Firebase Auth replaces this module entirely
 * (docs/FIREBASE_MIGRATION.md). PublicUser strips the password everywhere.
 */

interface Session {
  userId: string
  token: string
  expiresAt: number
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30 // 30 days

const toPublic = ({ password: _password, ...user }: User): PublicUser => user

function currentUser(): PublicUser | null {
  const session = appStore.get<Session | null>(STORAGE_KEYS.session, null)
  if (!session || session.expiresAt < Date.now()) return null
  const user = collection('users').find((entry) => entry.id === session.userId)
  if (!user || user.status === 'suspended') return null
  return toPublic(user)
}

export const authService = {
  currentUser,

  signIn(email: string, password: string): Promise<{ ok: true; user: PublicUser } | { ok: false; reason: string }> {
    const user = collection('users').find(
      (entry) => entry.email.toLowerCase() === email.trim().toLowerCase(),
    )
    if (!user || user.password !== password) {
      return respond({ ok: false, reason: 'Invalid email or password.' }, 400)
    }
    if (user.status === 'suspended') {
      return respond({ ok: false, reason: 'This account has been suspended. Contact support.' }, 400)
    }
    appStore.set(STORAGE_KEYS.session, {
      userId: user.id,
      token: generateId('sess'),
      expiresAt: Date.now() + SESSION_TTL_MS,
    } satisfies Session)
    return respond({ ok: true, user: toPublic(user) }, 400)
  },

  signUp(
    displayName: string,
    email: string,
    password: string,
  ): Promise<{ ok: true; user: PublicUser } | { ok: false; reason: string }> {
    const normalised = email.trim().toLowerCase()
    if (collection('users').some((entry) => entry.email.toLowerCase() === normalised)) {
      return respond({ ok: false, reason: 'An account with this email already exists.' }, 400)
    }
    const user: User = {
      id: generateId('u'),
      email: normalised,
      displayName: displayName.trim(),
      password,
      role: 'customer',
      status: 'active',
      createdAt: new Date().toISOString(),
    }
    mutate((db) => {
      db.users.push(user)
    })
    appStore.set(STORAGE_KEYS.session, {
      userId: user.id,
      token: generateId('sess'),
      expiresAt: Date.now() + SESSION_TTL_MS,
    } satisfies Session)
    return respond({ ok: true, user: toPublic(user) }, 500)
  },

  signOut(): Promise<void> {
    appStore.remove(STORAGE_KEYS.session)
    return respond(undefined, 150)
  },

  /** Mock — always "sends" a reset link. Firebase will do the real thing. */
  sendPasswordReset(email: string): Promise<{ ok: true }> {
    void email
    return respond({ ok: true }, 500)
  },

  updateProfile(userId: string, patch: Pick<User, 'displayName' | 'phone'>): Promise<PublicUser | null> {
    let updated: PublicUser | null = null
    mutate((db) => {
      const index = db.users.findIndex((entry) => entry.id === userId)
      if (index === -1) return
      db.users[index] = { ...db.users[index]!, ...patch }
      updated = toPublic(db.users[index]!)
    })
    return respond(updated)
  },

  upsertAddress(userId: string, address: Address): Promise<PublicUser | null> {
    let updated: PublicUser | null = null
    mutate((db) => {
      const index = db.users.findIndex((entry) => entry.id === userId)
      if (index === -1) return
      const user = db.users[index]!
      const addresses = [...(user.addresses ?? [])]
      const existing = addresses.findIndex((entry) => entry.id === address.id)
      const stored = { ...address, id: address.id || generateId('addr') }
      if (stored.isDefault) addresses.forEach((entry) => (entry.isDefault = false))
      if (existing === -1) {
        if (addresses.length === 0) stored.isDefault = true
        addresses.push(stored)
      } else {
        addresses[existing] = stored
      }
      db.users[index] = { ...user, addresses }
      updated = toPublic(db.users[index]!)
    })
    return respond(updated)
  },

  removeAddress(userId: string, addressId: string): Promise<PublicUser | null> {
    let updated: PublicUser | null = null
    mutate((db) => {
      const index = db.users.findIndex((entry) => entry.id === userId)
      if (index === -1) return
      const user = db.users[index]!
      const addresses = (user.addresses ?? []).filter((entry) => entry.id !== addressId)
      if (addresses.length > 0 && !addresses.some((entry) => entry.isDefault)) {
        addresses[0]!.isDefault = true
      }
      db.users[index] = { ...user, addresses }
      updated = toPublic(db.users[index]!)
    })
    return respond(updated)
  },
}
