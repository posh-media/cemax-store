import { ArrowRight, ShoppingBag, Trash2, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { QuantityStepper } from '@/components/ui/QuantityStepper'
import { EmptyState } from '@/components/ui/States'
import { useCart } from '@/context/cart-context'
import { formatNaira } from '@/lib/format'

/** Slide-over mini cart. */
export function CartDrawer() {
  const { lines, subtotal, drawerOpen, setDrawerOpen, setQuantity, remove } = useCart()
  const navigate = useNavigate()

  if (!drawerOpen) return null
  return (
    <div className="fixed inset-0 z-[65]">
      <div className="absolute inset-0 bg-ink/45" onClick={() => setDrawerOpen(false)} />
      <aside
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-pop animate-slide-in"
        style={{ animationName: 'slide-in-right' }}
        aria-label="Shopping cart"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-bold text-ink">Your cart</h2>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
            className="grid size-9 place-items-center rounded-md text-muted hover:bg-canvas"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {lines.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="size-7" aria-hidden />}
              title="Your cart is empty"
              body="Browse the shop and add gadgets you love."
              action={
                <Link to="/shop" onClick={() => setDrawerOpen(false)} className="btn-primary mt-2 h-10 px-4 text-sm">
                  Start shopping
                </Link>
              }
            />
          ) : (
            <ul className="space-y-4">
              {lines.map((line) => (
                <li key={`${line.product.id}|${line.variant?.key ?? ''}`} className="flex gap-3">
                  <Link to={`/product/${line.product.slug}`} onClick={() => setDrawerOpen(false)}>
                    <img
                      src={line.product.images[0]}
                      alt={line.product.name}
                      className="size-16 rounded-md border border-line bg-canvas object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${line.product.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="line-clamp-2 text-sm font-medium text-ink hover:text-brand"
                    >
                      {line.product.name}
                    </Link>
                    {line.variant && <p className="text-xs text-muted">{line.variant.label}</p>}
                    <div className="mt-1.5 flex items-center justify-between">
                      <QuantityStepper
                        small
                        value={line.quantity}
                        max={line.product.stock}
                        onChange={(next) => setQuantity(line.product, next, line.variant?.key)}
                      />
                      <span className="text-sm font-bold">{formatNaira(line.lineTotal)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(line.product.id, line.variant?.key)}
                    aria-label={`Remove ${line.product.name}`}
                    className="self-start p-1 text-muted hover:text-error"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {lines.length > 0 && (
          <div className="border-t border-line p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="text-base font-extrabold text-ink">{formatNaira(subtotal)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn-outline h-11 text-sm"
                onClick={() => {
                  setDrawerOpen(false)
                  navigate('/cart')
                }}
              >
                View cart
              </button>
              <button
                type="button"
                className="btn-primary h-11 text-sm"
                onClick={() => {
                  setDrawerOpen(false)
                  navigate('/checkout')
                }}
              >
                Checkout <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
