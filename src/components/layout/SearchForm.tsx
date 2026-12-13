import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { productsService } from '@/services/products.service'
import { searchSuggestions } from '@/lib/productFilters'
import { formatNaira } from '@/lib/format'
import { basePrice } from '@/lib/variants'
import type { Product } from '@/types'

/** Header search with live typeahead suggestions. */
export function SearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const [query, setQuery] = useState('')
  const [all, setAll] = useState<Product[]>([])
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    productsService.list().then(setAll).catch(() => setAll([]))
  }, [])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const suggestions = searchSuggestions(all, query)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setOpen(false)
    navigate(query.trim() ? `/shop?q=${encodeURIComponent(query.trim())}` : '/shop')
  }

  return (
    <div ref={boxRef} className="relative w-full">
      <form onSubmit={submit} role="search">
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
          placeholder="Search phones, gadgets, brands…"
          aria-label="Search products"
          aria-expanded={open && suggestions.length > 0}
          autoFocus={autoFocus}
          className="field h-10 rounded-full bg-canvas pl-4 pr-11"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-brand text-white hover:bg-brand-dark"
        >
          <Search className="size-4" aria-hidden />
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-card border border-line bg-white shadow-pop">
          {suggestions.map((product) => (
            <li key={product.id}>
              <Link
                to={`/product/${product.slug}`}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-canvas"
              >
                <img
                  src={product.images[0]}
                  alt=""
                  className="size-10 rounded-md bg-canvas object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{product.name}</span>
                  <span className="text-xs text-muted">{formatNaira(basePrice(product))}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
