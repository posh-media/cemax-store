import { Star, StarHalf } from 'lucide-react'

export function Rating({ value = 0, count, size = 'sm' }: { value?: number; count?: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'size-5' : 'size-3.5'
  const full = Math.floor(value)
  const half = value - full >= 0.4
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${value} out of 5`}>
      <span className="flex items-center gap-0.5 text-[#ffb020]">
        {Array.from({ length: 5 }, (_, i) => {
          const filled = i < full || (i === full && half)
          return i === full && half ? (
            <StarHalf key={i} className={cls} fill="currentColor" aria-hidden />
          ) : (
            <Star
              key={i}
              className={cls}
              fill={filled ? 'currentColor' : 'none'}
              strokeWidth={1.5}
              aria-hidden
            />
          )
        })}
      </span>
      {count != null && <span className="text-xs text-muted">({count})</span>}
    </span>
  )
}
