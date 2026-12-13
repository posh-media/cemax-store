import { collection, mutate, respond } from '@/services/db'
import type { PublicUser, User, UserRole, UserStatus } from '@/types'

const toPublic = ({ password: _password, ...user }: User): PublicUser => user

/** Admin-facing customer/user management. */
export const usersService = {
  list(): Promise<PublicUser[]> {
    return respond(collection('users').map(toPublic))
  },

  getById(id: string): Promise<PublicUser | null> {
    const user = collection('users').find((entry) => entry.id === id)
    return respond(user ? toPublic(user) : null)
  },

  setStatus(id: string, status: UserStatus): Promise<void> {
    mutate((db) => {
      const user = db.users.find((entry) => entry.id === id)
      if (user) user.status = status
    })
    return respond(undefined)
  },

  setRole(id: string, role: UserRole): Promise<void> {
    mutate((db) => {
      const user = db.users.find((entry) => entry.id === id)
      if (user) user.role = role
    })
    return respond(undefined)
  },
}
