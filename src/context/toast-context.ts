import { createContext, useContext } from 'react'

export interface ToastOptions {
  message: string
  tone?: 'success' | 'info' | 'error' | 'warning'
  action?: { label: string; to: string }
}

export const ToastContext = createContext<(toast: ToastOptions) => void>(() => {})

export const useToast = () => useContext(ToastContext)
