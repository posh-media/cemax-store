import { Minus, Plus } from 'lucide-react'

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  small = false,
}: {
  value: number
  min?: number
  max?: number
  onChange(next: number): void
  small?: boolean
}) {
  const size = small ? 'h-8 w-8' : 'h-10 w-10'
  const height = small ? 'h-8' : 'h-10'
  return (
    <div className={`inline-flex items-center rounded-control border border-line bg-white ${height}`}>
      <button
        type="button"
        aria-label="Decrease quantity"
        className={`${size} grid place-items-center text-muted hover:text-ink disabled:opacity-40`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={`${size} grid place-items-center text-muted hover:text-ink disabled:opacity-40`}
        disabled={max != null && value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}
