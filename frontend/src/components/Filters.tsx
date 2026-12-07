import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, SlidersHorizontal } from 'lucide-react'
import { cn } from '../lib/utils'

export interface CategoryOption {
  name: string
  slug: string
  sub?: boolean
}

export interface FilterOptions {
  categories: CategoryOption[]
  colors: string[]
  sizes: string[]
  priceRange: [number, number]
}

export interface FilterValues {
  category?: string
  color?: string
  size?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  sort?: string
  search?: string
}

interface FiltersProps {
  options: FilterOptions
  values: FilterValues
  onChange: (filters: Partial<FilterValues>) => void
  onClear: () => void
}

/** Count only *meaningful* filter values (ignores default minPrice/maxPrice). */
export function activeFilterCount(values: FilterValues): number {
  let n = 0
  if (values.category) n++
  if (values.color) n++
  if (values.size) n++
  if (values.inStock) n++
  if (values.sort) n++
  if (values.search) n++
  if ((values.minPrice ?? 0) > 0) n++
  if ((values.maxPrice ?? 50000) < 50000) n++
  return n
}

export default function Filters({ options, values, onChange, onClear }: FiltersProps) {
  const [isOpen, setIsOpen] = useState(false)
  const activeCount = activeFilterCount(values)

  // Lock page scroll while the sheet is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  return (
    <div className="flex items-center justify-between gap-3 mb-6">
      {/* Mobile filter toggle — opens the bottom sheet */}
      <button
        className="lg:hidden flex items-center gap-2.5 px-5 py-2.5 border border-border rounded-full text-[12px] font-semibold uppercase tracking-[0.14em] hover:border-ink dark:hover:border-white transition-colors"
        onClick={() => setIsOpen(true)}
      >
        <SlidersHorizontal className="w-4 h-4" />
        Filters
        {activeCount > 0 && (
          <span className="bg-gold text-ink text-[11px] w-5 h-5 rounded-full flex items-center justify-center font-bold">
            {activeCount}
          </span>
        )}
      </button>

      {/* Right side: category count (desktop) + clear */}
      <div className="flex items-center gap-4">
        <p className="hidden lg:block text-xs uppercase tracking-[0.2em] text-secondary">
          <span className="font-semibold text-primary dark:text-white">{options.categories.length}</span> categories
        </p>
        {activeCount > 0 && (
          <button
            onClick={onClear}
            className="link-luxe flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-secondary hover:text-primary dark:hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Mobile filter bottom-sheet */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="filter-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] lg:hidden"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              key="filter-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 bottom-0 z-50 lg:hidden bg-white dark:bg-[#151517] rounded-t-3xl shadow-luxe max-h-[85vh] flex flex-col"
              role="dialog"
              aria-label="Filters"
            >
              {/* Handle + header */}
              <div className="px-5 pt-3 pb-4 border-b border-gray-100 dark:border-dark-border">
                <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-white/20 mx-auto mb-3.5" aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <p className="font-display text-xl text-primary dark:text-white">Filters</p>
                  <button
                    onClick={() => setIsOpen(false)}
                    aria-label="Close filters"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-secondary hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable filter content */}
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-7">
                <FilterPanel options={options} values={values} onChange={onChange} onClear={onClear} />
              </div>

              {/* Footer CTA */}
              <div className="px-5 py-4 border-t border-gray-100 dark:border-dark-border">
                <button
                  onClick={() => setIsOpen(false)}
                  className="w-full py-3.5 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[12px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white dark:hover:bg-gold transition-colors duration-300"
                >
                  Show Results{activeCount > 0 ? ` (${activeCount})` : ''}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

// Desktop sidebar (lg+) — renders the shared panel in a fixed column
export function FilterSidebar({ options, values, onChange, onClear }: FiltersProps) {
  return (
    <aside className="hidden lg:block w-64 flex-shrink-0 space-y-7 pr-8 border-r border-gray-200 dark:border-dark-border">
      <FilterPanel options={options} values={values} onChange={onChange} onClear={onClear} />
    </aside>
  )
}

// Shared filter sections — used by both the desktop sidebar and the mobile sheet
function FilterPanel({ options, values, onChange, onClear }: FiltersProps) {
  const [expanded, setExpanded] = useState<string>('category')
  const [searchInput, setSearchInput] = useState(values.search || '')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Keep the input in sync when filters are cleared or a search comes in from outside
  useEffect(() => {
    setSearchInput(values.search || '')
  }, [values.search])

  // Debounce the search so typing doesn't fire a request on every keystroke
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onChange({ search: searchInput || undefined })
    }, 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  return (
    <div>
      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Search the collection…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="w-full px-5 py-3.5 bg-surface dark:bg-dark-surface border border-transparent focus:border-ink dark:focus:border-white rounded-full text-sm placeholder:text-secondary/60 focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
        />
      </div>

      {/* Category */}
      <FilterSection label="Category" isExpanded={expanded === 'category'} onToggle={() => setExpanded(expanded === 'category' ? '' : 'category')}>
        <div className="space-y-2.5 pt-3">
          {options.categories.map(cat => (
            <label
              key={cat.slug}
              className="flex items-center gap-3 cursor-pointer group"
              style={cat.sub ? { paddingLeft: '1rem' } : undefined}
            >
              <input
                type="radio"
                name="category"
                checked={values.category === cat.slug}
                onChange={() => onChange({ category: cat.slug })}
                className="accent-ink w-3.5 h-3.5"
              />
              <span className={cn('text-sm transition-colors group-hover:text-primary', cat.sub ? 'text-secondary' : 'text-primary dark:text-dark-text')}>
                {cat.name}
              </span>
            </label>
          ))}
        </div>
      </FilterSection>

      {/* Price Range */}
      <FilterSection label="Price" isExpanded={expanded === 'price'} onToggle={() => setExpanded(expanded === 'price' ? '' : 'price')}>
        <div className="pt-3 space-y-3">
          <div className="flex items-center gap-3">
            <input
              type="number"
              placeholder="Min"
              value={values.minPrice ?? ''}
              onChange={(e) => onChange({ minPrice: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-surface dark:bg-dark-surface border border-transparent focus:border-ink dark:focus:border-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
            />
            <span className="text-secondary">—</span>
            <input
              type="number"
              placeholder="Max"
              value={values.maxPrice ?? ''}
              onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-surface dark:bg-dark-surface border border-transparent focus:border-ink dark:focus:border-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all"
            />
          </div>
          <input
            type="range"
            min={0}
            max={50000}
            step={500}
            value={values.maxPrice || 50000}
            onChange={(e) => onChange({ maxPrice: Number(e.target.value) })}
            className="w-full accent-gold"
          />
          <div className="flex justify-between text-[11px] text-secondary tracking-wider">
            <span>Rs. 0</span>
            <span>Rs. {values.maxPrice || 50000}</span>
          </div>
        </div>
      </FilterSection>

      {/* Colors */}
      {options.colors.length > 0 && (
        <FilterSection label="Color" isExpanded={expanded === 'color'} onToggle={() => setExpanded(expanded === 'color' ? '' : 'color')}>
          <div className="flex flex-wrap gap-2.5 pt-3">
            {options.colors.map(color => (
              <button
                key={color}
                onClick={() => onChange({ color: color === values.color ? undefined : color })}
                className={cn(
                  'w-7 h-7 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#151517] transition-all duration-200',
                  values.color === color
                    ? 'ring-gold scale-110 shadow-luxe'
                    : 'ring-transparent hover:ring-gray-300 dark:hover:ring-gray-600'
                )}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </FilterSection>
      )}

      {/* Sizes */}
      {options.sizes.length > 0 && (
        <FilterSection label="Size" isExpanded={expanded === 'size'} onToggle={() => setExpanded(expanded === 'size' ? '' : 'size')}>
          <div className="grid grid-cols-3 gap-2 pt-3">
            {options.sizes.map(size => (
              <button
                key={size}
                onClick={() => onChange({ size: size === values.size ? undefined : size })}
                className={cn(
                  'py-2.5 text-[13px] rounded-full border font-medium transition-all duration-200',
                  values.size === size
                    ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink'
                    : 'border-gray-200 dark:border-dark-border text-secondary hover:border-ink dark:hover:border-white'
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </FilterSection>
      )}

      {/* In Stock */}
      <FilterSection label="Availability" isExpanded={expanded === 'stock'} onToggle={() => setExpanded(expanded === 'stock' ? '' : 'stock')}>
        <label className="flex items-center gap-3 cursor-pointer pt-3">
          <input
            type="checkbox"
            checked={values.inStock || false}
            onChange={(e) => onChange({ inStock: e.target.checked })}
            className="accent-ink w-4 h-4"
          />
          <span className="text-sm text-primary dark:text-dark-text">In stock only</span>
        </label>
      </FilterSection>

      {/* Sort */}
      <FilterSection label="Sort By" isExpanded={expanded === 'sort'} onToggle={() => setExpanded(expanded === 'sort' ? '' : 'sort')}>
        <select
          value={values.sort || ''}
          onChange={(e) => onChange({ sort: e.target.value || undefined })}
          className="w-full mt-3 px-4 py-3 bg-surface dark:bg-dark-surface border border-transparent focus:border-ink dark:focus:border-white rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 transition-all cursor-pointer"
        >
          <option value="">Featured</option>
          <option value="name_asc">Name: A to Z</option>
          <option value="name_desc">Name: Z to A</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="newest">Newest First</option>
        </select>
      </FilterSection>

      {activeFilterCount(values) > 0 && (
        <button
          onClick={onClear}
          className="w-full py-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-gold hover:text-primary dark:hover:text-white transition-colors"
        >
          Clear All Filters
        </button>
      )}
    </div>
  )
}

function FilterSection({ label, isExpanded, onToggle, children }: { label: string; isExpanded: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-primary dark:text-dark-text"
      >
        {label}
        <svg className={cn('w-4 h-4 transition-transform duration-300 text-secondary', isExpanded && 'rotate-180')} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isExpanded && <div className="pb-2 border-t border-gray-100 dark:border-dark-border">{children}</div>}
    </div>
  )
}
