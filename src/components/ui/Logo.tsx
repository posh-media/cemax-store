import { Link } from 'react-router-dom'
import { cx } from '@/lib/format'

/** Cemax wordmark — "C" badge + wordmark + tagline. */
export function Logo({ dark = false, to = '/' }: { dark?: boolean; to?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="Cemax home">
      <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-lg font-extrabold text-white">
        C
        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-[#ffb020]" aria-hidden />
      </span>
      <span className="leading-none">
        <span className={cx('block text-lg font-extrabold tracking-tight', dark ? 'text-white' : 'text-ink')}>
          Cemax
        </span>
        <span className={cx('block text-[10px] font-medium', dark ? 'text-white/60' : 'text-muted')}>
          Discover. Shop. Upgrade.
        </span>
      </span>
    </Link>
  )
}
