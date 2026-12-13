import type { DeliveryMethodId, PaymentMethod } from '@/types'
import { isDeliveryMethodId } from '@/lib/delivery'
import { PAYMENT_METHODS } from '@/lib/constants'
import { NIGERIAN_LGAS, NIGERIAN_STATES } from '@/lib/nigeria'

export interface CheckoutValues {
  fullName: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  lga: string
  instructions: string
  paymentMethod: PaymentMethod
  deliveryMethod: DeliveryMethodId
}

export type CheckoutField = keyof CheckoutValues
export type CheckoutErrors = Partial<Record<CheckoutField, string>>

export const emptyCheckoutValues: CheckoutValues = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  lga: '',
  instructions: '',
  paymentMethod: 'bachs',
  deliveryMethod: 'standard',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
/** Nigerian mobile numbers: 080…, 23480… or +23480… */
const PHONE_PATTERN = /^(?:\+?234|0)[789][01]\d{8}$/

export const normalisePhone = (phone: string) => phone.replace(/[\s()-]/g, '')

const validators: Record<CheckoutField, (value: string, values: CheckoutValues) => string | undefined> = {
  fullName: (value) => (value.trim().length < 3 ? 'Enter your full name.' : undefined),
  email: (value) =>
    !value.trim()
      ? 'Enter your email address.'
      : !EMAIL_PATTERN.test(value.trim())
        ? 'Enter a valid email address, for example name@example.com.'
        : undefined,
  phone: (value) =>
    !value.trim()
      ? 'Enter your phone number.'
      : !PHONE_PATTERN.test(normalisePhone(value))
        ? 'Enter a valid Nigerian mobile number, for example 0803 123 4567.'
        : undefined,
  // Pickup orders collect at the store — no delivery address required.
  address: (value, values) =>
    values.deliveryMethod === 'pickup' || value.trim().length >= 5
      ? undefined
      : 'Enter your street address.',
  // States with a curated LGA list show a select instead of the city input.
  city: (value, values) =>
    values.deliveryMethod === 'pickup' ||
    (NIGERIAN_LGAS[values.state]?.length ?? 0) > 0 ||
    value.trim().length >= 2
      ? undefined
      : 'Enter your city or town.',
  state: (value, values) =>
    values.deliveryMethod === 'pickup' || NIGERIAN_STATES.includes(value)
      ? undefined
      : 'Select your state.',
  lga: (value, values) =>
    values.deliveryMethod === 'pickup' ||
    (NIGERIAN_LGAS[values.state]?.length ?? 0) === 0 ||
    value.trim()
      ? undefined
      : 'Select your LGA.',
  instructions: (value) =>
    value.length > 300 ? 'Keep delivery instructions under 300 characters.' : undefined,
  paymentMethod: (value) =>
    !(PAYMENT_METHODS as readonly string[]).includes(value) ? 'Choose a payment method.' : undefined,
  deliveryMethod: (value) => (!isDeliveryMethodId(value) ? 'Choose a delivery method.' : undefined),
}

export const validateField = (field: CheckoutField, values: CheckoutValues) =>
  validators[field](values[field], values)

export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {}
  for (const field of Object.keys(validators) as CheckoutField[]) {
    const message = validateField(field, values)
    if (message) errors[field] = message
  }
  return errors
}
