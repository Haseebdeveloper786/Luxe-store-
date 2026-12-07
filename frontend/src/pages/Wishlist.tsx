import React from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Heart, Trash2, ShoppingBag } from 'lucide-react'
import api from '../lib/api'
import { cn, formatPrice } from '../lib/utils'
import type { WishlistItem } from '../types'
import LoadingScreen from '../components/LoadingScreen'

export default function Wishlist() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const { data: items, isLoading, refetch } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.get<WishlistItem[]>('/wishlist').then(r => r.data),
    enabled: !!token,
  })

  const handleRemove = async (itemId: string) => {
    await api.delete(`/wishlist/${itemId}`)
    refetch()
  }

  const handleMoveToCart = (item: WishlistItem) => {
    localStorage.setItem('quickBuyVariantId', item.product_variant_id)
    navigate('/checkout')
  }

  if (!token) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-surface dark:bg-[#151517] shadow-luxe flex items-center justify-center mb-7">
          <Heart className="w-8 h-8 text-gold" />
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance text-primary dark:text-white mb-3">
          Sign in to view your wishlist
        </h1>
        <p className="text-secondary mb-8">Your saved pieces are waiting for you.</p>
        <Link to="/login" className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
          Sign In
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-2">Saved for later</p>
        <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-balance text-primary dark:text-white mb-10">
          My Wishlist <span className="text-gold">({items?.length ?? 0})</span>
        </h1>
      </motion.div>

      {isLoading ? (
        <LoadingScreen message="Loading your wishlist..." />
      ) : !items || items.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto rounded-full bg-surface dark:bg-[#151517] shadow-luxe flex items-center justify-center mb-7">
            <Heart className="w-8 h-8 text-gold" />
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-medium tracking-tight text-primary dark:text-white mb-2">Your wishlist is empty</h2>
          <p className="text-secondary mb-8">Start adding the pieces you love.</p>
          <Link to="/shop" className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="group relative bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl overflow-hidden"
            >
              <Link to={`/product/${item.product.slug}`} className="block">
                <div className="relative aspect-[3/4] overflow-hidden bg-gray-100 dark:bg-[#1c1c1f]">
                  {item.product.images[0]?.url && (
                    <img
                      src={item.product.images[0].url}
                      alt={item.product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  )}
                </div>
              </Link>
              <button
                onClick={(e) => { e.preventDefault(); handleRemove(item.id); }}
                className="absolute top-3 right-3 w-8 h-8 bg-white/90 dark:bg-ink/80 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 dark:hover:bg-red-950/40"
                title="Remove from wishlist"
              >
                <Trash2 className="w-4 h-4 text-gray-600 dark:text-gray-300 hover:text-red-500" />
              </button>
              <div className="p-4">
                <Link to={`/product/${item.product.slug}`}>
                  <h3 className="font-display font-medium text-[15px] tracking-tight text-primary dark:text-white truncate">{item.product.name}</h3>
                  <p className="text-[11px] text-secondary mb-2 uppercase tracking-[0.12em] mt-1">
                    {item.product.color} / {item.product.size}
                  </p>
                </Link>
                <div className="flex items-center justify-between mt-3.5">
                  <span className="font-semibold text-gold">{formatPrice(item.product.price)}</span>
                  <button
                    onClick={() => handleMoveToCart(item)}
                    className="w-9 h-9 bg-ink text-white dark:bg-white dark:text-ink rounded-full flex items-center justify-center hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
                    title="Move to bag"
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

