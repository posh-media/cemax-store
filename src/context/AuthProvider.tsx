import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from '@/context/auth-context'
import { authService } from '@/services/auth.service'
import { onDbChange } from '@/services/db'
import type { Address, PublicUser } from '@/types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => authService.currentUser())
  const [loading, setLoading] = useState(false)

  // Re-read the session user when the users collection changes elsewhere
  // (admin suspension, profile edit from another tab).
  useEffect(
    () =>
      onDbChange(() => {
        setUser(authService.currentUser())
      }),
    [],
  )

  const requireUser = useCallback(() => {
    const current = authService.currentUser()
    if (!current) throw new Error('You are signed out.')
    return current
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      isAdmin: user?.role === 'admin',
      async signIn(email, password) {
        setLoading(true)
        try {
          const result = await authService.signIn(email, password)
          if (!result.ok) throw new Error(result.reason)
          setUser(result.user)
        } finally {
          setLoading(false)
        }
      },
      async signUp(name, email, password) {
        setLoading(true)
        try {
          const result = await authService.signUp(name, email, password)
          if (!result.ok) throw new Error(result.reason)
          setUser(result.user)
        } finally {
          setLoading(false)
        }
      },
      async signOut() {
        await authService.signOut()
        setUser(null)
      },
      async sendPasswordReset(email) {
        await authService.sendPasswordReset(email)
      },
      async updateProfile(patch) {
        const current = requireUser()
        const next = await authService.updateProfile(current.id, {
          displayName: patch.displayName ?? current.displayName,
          phone: patch.phone ?? current.phone,
        })
        if (next) setUser(next)
      },
      async saveAddress(address: Address) {
        const current = requireUser()
        const next = await authService.upsertAddress(current.id, address)
        if (next) setUser(next)
      },
      async removeAddress(addressId) {
        const current = requireUser()
        const next = await authService.removeAddress(current.id, addressId)
        if (next) setUser(next)
      },
    }),
    [user, loading, requireUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
