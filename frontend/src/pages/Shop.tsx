import React, { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import Filters, { FilterSidebar } from '../components/Filters'
import ProductCard from '../components/ProductCard'
import LoadingScreen from '../components/LoadingScreen'
import api from '../lib/api'
import { cn } from '../lib/utils'
import type { Product, Category } from '../types'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const ALL_COLORS = ['#1D1D1F', '#FFFFFF', '#8B4513', '#000080', '#808080', '#FF0000', '#008000', '#FFA500', '#0000FF']
const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parseInt(searchParams.get('page') || '1')
  const category = searchParams.get('category') || undefined
  const sort = searchParams.get('sort') || undefined
  const search = searchParams.get('search') || undefined
  const color = searchParams.get('color') || undefined
  const size = searchParams.get('size') || undefined
  const minPrice = parseFloat(searchParams.get('minPrice') || '0')
  const maxPrice = parseFloat(searchParams.get('maxPrice') || '50000')
  const inStock = searchParams.get('inStock') === 'true'
  const bestseller = searchParams.get('bestseller') === 'true'
  const isNew = searchParams.get('new') === 'true'

  const [filters, setFilters] = useState({ category, sort, search, color, size, minPrice, maxPrice, inStock, bestseller, isNew })

  // Build URL params
  const buildQuery = () => {
    const q: Record<string, string> = {}
    if (category) q.category = category
    if (sort) q.sort = sort
    else if (category) q.sort = 'name_asc' // category pages default to A–Z
    if (search) q.search = search
    if (color) q.color = color
    if (size) q.size = size
    if (!isNaN(minPrice)) q.min_price = String(minPrice)
    if (!isNaN(maxPrice) && maxPrice < 50000) q.max_price = String(maxPrice)
    if (inStock) q.in_stock = 'true'
    if (bestseller) q.bestseller = 'true'
    if (isNew) q.new_arrival = 'true'
    q.page = String(page)
    q.limit = '12'
    return new URLSearchParams(q).toString()
  }

  const { data, isLoading } = useQuery({
    queryKey: ['products', buildQuery()],
    queryFn: () => api.get(`/products?${buildQuery()}`).then(r => r.data),
    placeholderData: (previousData) => previousData,
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories').then(r => r.data),
  })

  // Category options for the sidebar: top-level + their subcategories
  const categoryOptions = useMemo(() => {
    const opts: { name: string; slug: string; sub?: boolean }[] = []
    for (const c of categories || []) {
      opts.push({ name: c.name, slug: c.slug })
      for (const ch of c.children || []) opts.push({ name: ch.name, slug: ch.slug, sub: true })
    }
    return opts
  }, [categories])

  // Find a category (top-level or sub) by slug
  const findCategory = (slug: string) => {
    for (const c of categories || []) {
      if (c.slug === slug) return c
      const child = c.children?.find(ch => ch.slug === slug)
      if (child) return child
    }
    return undefined
  }

  const activeCategory = category ? findCategory(category) : undefined

  // Subcategory chips: children of the selected top-level category
  const chipCategories = useMemo(() => {
    if (!category || !categories) return []
    const top = categories.find(c => c.slug === category)
    if (top) return top.children || []
    for (const c of categories) {
      if (c.children?.some(ch => ch.slug === category)) return c.children || []
    }
    return []
  }, [categories, category])

  // Parent slug (for the "All" chip) when viewing a subcategory
  const parentSlug = useMemo(() => {
    if (!category) return undefined
    if (categories?.some(c => c.slug === category)) return category
    for (const c of categories || []) {
      if (c.children?.some(ch => ch.slug === category)) return c.slug
    }
    return undefined
  }, [categories, category])

  // Sync params
  useEffect(() => {
    const params: Record<string, string | number | boolean> = {}
    if (category) params.category = category
    if (sort) params.sort = sort
    if (search) params.search = search
    if (color) params.color = color
    if (size) params.size = size
    if (!isNaN(minPrice)) params.minPrice = minPrice
    if (!isNaN(maxPrice)) params.maxPrice = maxPrice
    if (inStock) params.inStock = true
    if (bestseller) params.bestseller = true
    if (isNew) params.new = true
    if (page > 1) params.page = page
    setSearchParams(new URLSearchParams(params as Record<string, string>).toString(), { replace: true })
  }, []) // eslint-disable-line

  const handleFilterChange = (updates: Partial<typeof filters>) => {
    setFilters(prev => ({ ...prev, ...updates }))
    setSearchParams(prev => {
      Object.keys(updates).forEach(k => prev.delete(k))
      Object.entries(updates).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') prev.set(k, String(v))
      })
      prev.set('page', '1')
      return prev
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearFilters = () => {
    setFilters({ category: undefined, sort: undefined, search: undefined, color: undefined, size: undefined, minPrice: 0, maxPrice: 50000, inStock: false, bestseller: false, isNew: false })
    setSearchParams({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Navigate to a specific page while preserving all active filters
  const goToPage = (p: number) => {
    if (p < 1) return
    const newParams = new URLSearchParams(searchParams)
    if (p === 1) newParams.delete('page')
    else newParams.set('page', String(p))
    setSearchParams(newParams)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const totalPages = data?.total_pages || 1
  const currentPage = page <= totalPages ? page : 1

  if (isLoading && page === 1) return <LoadingScreen message="Loading products..." />

  return (
    <div className="bg-white dark:bg-[#0a0a0b]">
      {/* Editorial page header */}
      <div className="max-w-7xl mx-auto px-4 pt-12 pb-8 md:pt-16 md:pb-10">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-[11px] uppercase tracking-luxe text-gold mb-3"
        >
          The Collection
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl md:text-6xl font-medium leading-[1.05] tracking-tight text-balance text-primary dark:text-white"
        >
          {activeCategory ? activeCategory.name : 'All Products'}
        </motion.h1>
      </div>

      {/* Sub-category chips */}
      {chipCategories.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 pb-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleFilterChange({ category: parentSlug })}
              className={cn(
                'px-5 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-[0.14em] border transition-all duration-300',
                (!category || category === parentSlug)
                  ? 'bg-ink text-white border-ink dark:bg-white dark:text-ink dark:border-white'
                  : 'border-border text-secondary hover:border-ink dark:hover:border-white'
              )}
            >
              {activeCategory?.name || 'All'}
            </button>
            {chipCategories.map(ch => (
              <button
                key={ch.slug}
                onClick={() => handleFilterChange({ category: ch.slug })}
                className={cn(
                  'px-5 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-[0.14em] border transition-all duration-300',
                  category === ch.slug
                    ? 'bg-ink text-white border-ink dark:bg-white dark:text-ink dark:border-white'
                    : 'border-border text-secondary hover:border-ink dark:hover:border-white'
                )}
              >
                {ch.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 pb-20">
        <div className="flex gap-8">
          {/* Sidebar */}
          <FilterSidebar
            options={{ categories: categoryOptions, colors: ALL_COLORS, sizes: ALL_SIZES, priceRange: [0, 50000] }}
            values={filters}
            onChange={handleFilterChange}
            onClear={clearFilters}
          />

          {/* Product Grid */}
          <div className="flex-1">
            <Filters
              options={{ categories: categoryOptions, colors: ALL_COLORS, sizes: ALL_SIZES, priceRange: [0, 50000] }}
              values={filters}
              onChange={handleFilterChange}
              onClear={clearFilters}
            />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-8">
              <p className="text-xs uppercase tracking-[0.2em] text-secondary">
                Showing <span className="font-semibold text-primary dark:text-white">{(data?.data || []).length}</span> of <span className="font-semibold text-primary dark:text-white">{data?.total}</span> pieces
              </p>
              <select
                value={filters.sort || ''}
                onChange={e => handleFilterChange({ sort: e.target.value || undefined })}
                className="w-full sm:w-auto px-5 py-2.5 border border-border rounded-full text-[13px] font-medium bg-transparent focus:outline-none focus:ring-2 focus:ring-gold transition-all cursor-pointer"
              >
                <option value="">Featured</option>
                <option value="name_asc">Name: A to Z</option>
                <option value="name_desc">Name: Z to A</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest First</option>
              </select>
            </div>

            {(data?.data || []).length === 0 ? (
              <div className="text-center py-24">
                <p className="font-display text-2xl md:text-3xl text-primary dark:text-white mb-3">Nothing found</p>
                <p className="text-secondary text-sm mb-6">No pieces match your criteria. Refine or reset the filters.</p>
                <button
                  onClick={clearFilters}
                  className="px-8 py-3.5 bg-ink text-white dark:bg-white dark:text-ink text-[12px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-gold hover:text-white dark:hover:bg-gold transition-colors duration-300"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                {(data?.data || []).map((product: Product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2.5 mt-14">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                  className="w-10 h-10 rounded-full border border-border flex items-center justify-center disabled:opacity-30 hover:border-ink dark:hover:border-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => goToPage(p)}
                    className={cn(
                      'w-10 h-10 rounded-full text-sm font-medium flex items-center justify-center transition-all duration-300',
                      p === currentPage
                        ? 'bg-ink text-white dark:bg-white dark:text-ink'
                        : 'border border-border text-secondary hover:border-ink dark:hover:border-white'
                    )}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => goToPage(currentPage + 1)}
                  className="w-10 h-10 rounded-full border border-border flex items-center justify-center disabled:opacity-30 hover:border-ink dark:hover:border-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
