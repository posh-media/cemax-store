import { Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ProductGrid } from '@/components/product/ProductGrid'
import { EmptyState, PageLoader } from '@/components/ui/States'
import { useCountdown } from '@/hooks/useCountdown'
import { usePageMeta } from '@/hooks/usePageMeta'
import { isOnSale } from '@/lib/productFilters'
import { isFlashSaleLive } from '@/lib/variants'
import { productsService } from '@/services/products.service'
import { onDbChange } from '@/services/db'
import type { Product } from '@/types'

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <span className="grid min-w-16 place-items-center rounded-xl bg-white/15 px-3 py-2 backdrop-blur">
      <span className="text-2xl font-extrabold tabular-nums">{String(value).padStart(2, '0')}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-white/70">{label}</span>
    </span>
  )
}

export default function DealsPage() {
  usePageMeta('Deals & flash sale', 'Flash-sale and discounted gadgets at Cemax.')
  const [products, setProducts] = useState<Product[] | null>(null)

  useEffect(() => {
    const load = () => productsService.list().then(setProducts)
    load()
    return onDbChange(load)
  }, [])

  const flash = (products ?? []).filter((product) => isFlashSaleLive(product))
  const nearestEnd = flash
    .map((product) => product.flashSaleEndsAt)
    .filter(Boolean)
    .sort()
    .at(0)
  const countdown = useCountdown(nearestEnd)
  const discounted = (products ?? [])
    .filter((product) => isOnSale(product) && !isFlashSaleLive(product))
    .sort((a, b) => (b.originalPrice! - b.price) / b.originalPrice! - (a.originalPrice! - a.price) / a.originalPrice!)

  if (products === null) return <PageLoader label="Loading deals" />

  return (
    <div className="container-page py-8">
      {/* Flash banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand to-[#7c2d12] p-6 text-white sm:p-10">
        <Zap className="absolute -right-8 -top-8 size-48 text-white/10" aria-hidden />
        <p className="text-xs font-bold uppercase tracking-widest text-white/70">Flash sale</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Deals too hot to last</h1>
        {nearestEnd && !countdown.expired ? (
          <div className="mt-5 flex items-center gap-2">
            <CountdownUnit value={countdown.days} label="days" />
            <CountdownUnit value={countdown.hours} label="hrs" />
            <CountdownUnit value={countdown.minutes} label="min" />
            <CountdownUnit value={countdown.seconds} label="sec" />
          </div>
        ) : (
          <p className="mt-3 text-sm text-white/80">New flash deals drop every Friday — check back!</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold text-ink">Flash sale — live now</h2>
        {flash.length === 0 ? (
          <EmptyState
            icon={<Zap className="size-7" aria-hidden />}
            title="No live flash deals right now"
            body="Flash sales move fast — check back soon or browse today's discounts below."
          />
        ) : (
          <ProductGrid products={flash} />
        )}
      </section>

      {discounted.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-ink">More discounts</h2>
          <ProductGrid products={discounted} />
        </section>
      )}
    </div>
  )
}
