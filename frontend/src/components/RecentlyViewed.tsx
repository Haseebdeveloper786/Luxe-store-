import ProductCard from './ProductCard'
import { useRecentSlugs, useRecentlyViewedProducts } from '../hooks/useRecentlyViewed'

export default function RecentlyViewed() {
  const slugs = useRecentSlugs()
  const products = useRecentlyViewedProducts(slugs)

  if (products.length === 0) return null

  return (
    <section className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-14 border-t border-gray-200 dark:border-dark-border">
      <div className="mb-9">
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-2.5">You looked at</p>
        <h2 className="font-display text-2xl md:text-3xl font-medium tracking-tight text-balance text-primary dark:text-white">
          Recently Viewed
        </h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-7">
        {products.map(p => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}
