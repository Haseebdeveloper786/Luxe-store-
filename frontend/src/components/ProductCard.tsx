import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { cn, formatPrice } from '../lib/utils'
import type { Product, WishlistItem } from '../types'
import { ShoppingCart, Heart, Eye, Scale } from 'lucide-react'
import api from '../lib/api'
import { useCart } from '../hooks/useCart'
import QuickViewModal from './QuickViewModal'
import { useCompare } from '../context/CompareContext'
import { toast } from 'sonner'

interface ProductCardProps {
  product: Product
  className?: string
}

export default function ProductCard({ product, className }: ProductCardProps) {
  const primaryImage = product.images.find(img => img.is_primary) || product.images[0]
  const secondaryImage = product.images.find(img => !img.is_primary) || product.images[1]
  const variant = product.variants[0]
  const price = variant?.price || 0
  const comparePrice = variant?.compare_at_price || 0
  const hasDiscount = comparePrice > price

  const token = localStorage.getItem('token')
  const { addItem } = useCart()
  const queryClient = useQueryClient()
  const [adding, setAdding] = useState(false)
  const [quickView, setQuickView] = useState(false)

  const { addToCompare, canAddMore, isInCompare } = useCompare()

  const handleAddToBag = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!variant) {
      toast.error('No variant available')
      return
    }
    if (variant.inventory_quantity <= 0) {
      toast.error('Out of stock')
      return
    }
    setAdding(true)
    try {
      await addItem(variant.id, 1)
      toast.success('Added to bag', { description: product.name })
    } catch {
      toast.error('Could not add to bag')
    } finally {
      setAdding(false)
    }
  }

  const { data: wishlistItems } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.get<WishlistItem[]>('/wishlist').then(r => r.data),
    enabled: !!token,
    staleTime: 60_000,
  })

  const isInWishlist = wishlistItems?.some(w => w.product_variant_id === variant?.id) || false

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!variant) return
    if (!token) {
      toast.info('Sign in to save items to your wishlist', { description: product.name })
      localStorage.setItem('redirectAfterLogin', window.location.pathname)
      window.location.href = '/login'
      return
    }
    try {
      if (isInWishlist) {
        const res = await api.get<WishlistItem[]>('/wishlist')
        const item = res.data.find(w => w.product_variant_id === variant.id)
        if (item) await api.delete(`/wishlist/${item.id}`)
        toast.success('Removed from wishlist', { description: product.name })
      } else {
        await api.post('/wishlist/add', { product_variant_id: variant.id })
        toast.success('Added to wishlist', { description: product.name })
      }
      queryClient.invalidateQueries({ queryKey: ['wishlist'] })
    } catch {
      // Already in wishlist — silent
    }
  }

  const outOfStock = !variant || variant.inventory_quantity <= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn('group relative bg-white dark:bg-[#151517] rounded-2xl overflow-hidden cursor-pointer transition-shadow duration-500 hover:shadow-luxe', className)}
    >
      {/* Image */}
      <Link to={`/product/${product.slug}`}>
        <div className="relative aspect-[3/4] overflow-hidden bg-surface dark:bg-dark-surface">
          {primaryImage && (
            <img
              src={primaryImage.url}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] group-hover:opacity-0"
            />
          )}
          {secondaryImage && (
            <img
              src={secondaryImage.url}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] scale-[1.05]"
            />
          )}

          {/* Premium shine sweep */}
          <div className="shine-sweep" aria-hidden="true" />

          {/* Badges */}
          {product.is_new_arrival && !product.is_on_sale && (
            <span className="absolute top-3.5 left-3.5 bg-ink/85 backdrop-blur-sm text-white text-[10px] font-semibold uppercase tracking-[0.18em] px-3 py-1.5 rounded-full">
              New
            </span>
          )}
          {product.is_on_sale && (
            <span className="absolute top-3.5 left-3.5 bg-gold text-ink text-[10px] font-semibold uppercase tracking-[0.18em] px-3 py-1.5 rounded-full">
              Sale
            </span>
          )}
          {variant && variant.inventory_quantity > 0 && variant.inventory_quantity <= 3 && (
            <span className="absolute bottom-3.5 left-3.5 bg-white/90 backdrop-blur-sm text-ink text-[10px] font-medium px-3 py-1.5 rounded-full">
              Only {variant.inventory_quantity} left
            </span>
          )}
          {outOfStock && (
            <div className="absolute inset-0 bg-white/55 dark:bg-black/55 backdrop-blur-[2px] flex items-center justify-center">
              <span className="bg-ink/85 text-white text-[11px] font-semibold uppercase tracking-[0.15em] px-4 py-2 rounded-full">
                Sold Out
              </span>
            </div>
          )}

          {/* Wishlist */}
          <button
            onClick={handleToggleWishlist}
            aria-label="Toggle wishlist"
            className={cn(
              'absolute top-3.5 right-3.5 w-9 h-9 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center shadow-luxe transition-all duration-300',
              isInWishlist ? 'opacity-100' : 'md:opacity-0 md:group-hover:opacity-100'
            )}
          >
            <Heart className={cn('w-4 h-4 transition-all', isInWishlist ? 'fill-red-500 text-red-500' : 'text-gray-700 hover:scale-110')} />
          </button>

          {/* Compare — hidden on touch, hover-only on desktop */}
          <div className="hidden md:flex md:opacity-0 md:group-hover:opacity-100 absolute top-14 right-3.5 w-9 h-9 bg-white/90 backdrop-blur-md rounded-full items-center justify-center shadow-luxe transition-all duration-300">
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCompare(product) }}
              disabled={!canAddMore && !isInCompare(product.id)}
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center transition-all',
                isInCompare(product.id) ? 'bg-ink text-white' : 'text-gray-700 hover:bg-surface'
              )}
              title={isInCompare(product.id) ? 'Remove from compare' : 'Add to compare'}
            >
              <Scale className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Actions — visible on touch, hover-only on desktop */}
          <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-3.5 flex gap-2 transition-all duration-300 ease-out
            md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setQuickView(true) }}
              aria-label="Quick view"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 bg-white/95 backdrop-blur-md rounded-full shadow-luxe hover:bg-gold hover:text-white transition-colors flex items-center justify-center"
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={handleAddToBag}
              disabled={adding || outOfStock}
              className="flex-1 h-11 bg-white/95 backdrop-blur-md rounded-full shadow-luxe text-[13px] font-semibold uppercase tracking-[0.1em] hover:bg-ink hover:text-white transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-4 h-4" />
              {adding ? 'Adding…' : 'Add to Bag'}
            </button>
          </div>
        </div>
      </Link>

      {/* Info */}
      <div className="px-4 pb-5 pt-4">
        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-display text-lg font-medium tracking-tight mb-1 truncate text-primary dark:text-white">
            {product.name}
          </h3>
          <p className="text-secondary text-xs leading-relaxed line-clamp-2 mb-3">{product.short_description}</p>
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="font-semibold text-sm tracking-tight">{formatPrice(price)}</span>
          {hasDiscount && (
            <>
              <span className="text-secondary text-xs line-through decoration-red-400/70">{formatPrice(comparePrice)}</span>
              <span className="text-gold text-[11px] font-semibold tracking-wide uppercase">
                −{Math.round(((comparePrice - price) / comparePrice) * 100)}%
              </span>
            </>
          )}
        </div>
        {/* Color Swatches */}
        {product.variants.length > 0 && (
          <div className="flex items-center gap-1.5 mt-3.5">
            {product.variants.slice(0, 4).map((v, i) => (
              <div
                key={i}
                className="w-[18px] h-[18px] rounded-full border border-gray-300/70 shadow-sm"
                style={{ backgroundColor: v.color }}
                title={v.color}
              />
            ))}
            {product.variants.length > 4 && (
              <span className="text-[11px] text-secondary self-center ml-1">+{product.variants.length - 4} more</span>
            )}
          </div>
        )}
      </div>

      <QuickViewModal product={product} open={quickView} onClose={() => setQuickView(false)} />
    </motion.div>
  )
}
