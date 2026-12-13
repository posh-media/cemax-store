import { createContext, useContext } from 'react'
import type { Address, PublicUser } from '@/types'

export interface AuthState {
  user: PublicUser | null
  loading: boolean
  isAdmin: boolean
  signIn(email: string, password: string): Promise<void>
  signUp(name: string, email: string, password: string): Promise<void>
  signOut(): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  updateProfile(patch: { displayName?: string; phone?: string }): Promise<void>
  saveAddress(address: Address): Promise<void>
  removeAddress(addressId: string): Promise<void>
}

export const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  isAdmin: false,
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  sendPasswordReset: async () => {},
  updateProfile: async () => {},
  saveAddress: async () => {},
  removeAddress: async () => {},
})

export const useAuth = () => useContext(AuthContext)
