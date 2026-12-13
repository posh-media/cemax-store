import { MessageCircle } from 'lucide-react'
import { getSettings } from '@/services/db'

/** Floating WhatsApp contact button — uses the settings phone number. */
export function WhatsAppButton() {
  const number = getSettings().whatsappNumber ?? '2348037000001'
  const message = encodeURIComponent('Hello Cemax! I need help with an order.')
  return (
    <a
      href={`https://wa.me/${number}?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-5 z-50 grid size-13 place-items-center rounded-full bg-[#25d366] text-white shadow-pop transition-transform hover:scale-105"
    >
      <MessageCircle className="size-6" fill="currentColor" aria-hidden />
    </a>
  )
}
