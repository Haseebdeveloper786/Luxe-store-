import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCart } from '../hooks/useCart'
import LoadingScreen from '../components/LoadingScreen'
import { formatPrice, cn } from '../lib/utils'
import { Trash2, Plus, Minus } from 'lucide-react'

export default function Cart() {
  const { cart, isLoading, totalItems, subtotal, removeItem, updateItem } = useCart()
  const shipping = subtotal >= 5000 ? 0 : 250
  const total = subtotal + shipping

  if (isLoading) return <LoadingScreen message="Loading your bag..." />

  if (!cart?.items.length) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-surface dark:bg-[#151517] flex items-center justify-center mb-6 shadow-luxe">
          <svg className="w-8 h-8 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance text-primary dark:text-white mb-3">
          Your bag is empty
        </h1>
        <p className="text-secondary mb-8">Discover pieces worth keeping.</p>
        <Link
          to="/shop"
          className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-8 md:py-12">
      <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Your selection</p>
      <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-balance text-primary dark:text-white mb-10">
        Shopping Bag <span className="text-gold">({totalItems})</span>
      </h1>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map(item => {
            const v = item.product_variant
            // Backend returns flat fields; fall back to nested shape if present
            const img = item.product_image || v?.images?.find((i: any) => i.is_primary)?.url || v?.images?.[0]?.url || ''
            const name = item.product_name || v?.product?.name || 'Product'
            const slug = item.product_slug || v?.product?.slug || ''
            const color = item.color ?? v?.color ?? ''
            const size = item.size ?? v?.size ?? ''
            const price = item.price ?? v?.price ?? 0
            if (!item.quantity && !price && !name) return null
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex gap-5 p-4 bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-2xl"
              >
                <div className="w-24 h-32 bg-surface dark:bg-dark-surface rounded-xl overflow-hidden flex-shrink-0">
                  {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={slug ? `/product/${slug}` : '/shop'} className="font-display text-lg font-medium tracking-tight hover:text-gold transition-colors truncate block">
                    {name}
                  </Link>
                  <p className="text-xs text-secondary mt-1 uppercase tracking-wider">{[color, size].filter(Boolean).join(' / ')}</p>
                  <p className="font-medium mt-2.5">{formatPrice(price)}</p>
                  <div className="flex items-center gap-4 mt-3.5">
                    <div className="flex items-center border border-gray-300 dark:border-dark-border rounded-full">
                      <button onClick={() => updateItem(item.id, Math.max(1, item.quantity - 1))} className="px-3 py-1.5 hover:text-gold transition-colors">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-3 text-sm font-medium">{item.quantity}</span>
                      <button onClick={() => updateItem(item.id, item.quantity + 1)} className="px-3 py-1.5 hover:text-gold transition-colors">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item.id)} aria-label="Remove item" className="text-secondary hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="text-right font-medium">
                  {formatPrice(price * item.quantity)}
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Summary */}
        <div className="bg-surface dark:bg-[#151517] rounded-3xl p-6 md:p-7 h-fit sticky top-24 border border-gray-200 dark:border-dark-border">
          <h2 className="font-display text-2xl font-medium tracking-tight mb-5">Order Summary</h2>
          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between text-secondary"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between text-secondary"><span>Shipping</span><span>{shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</span></div>
            {shipping === 0 && <p className="text-gold text-xs uppercase tracking-wider">You've unlocked complimentary shipping</p>}
            {shipping > 0 && (
              <div className="pt-2">
                <div className="flex justify-between text-xs text-secondary mb-1.5">
                  <span>Free shipping progress</span>
                  <span>{formatPrice(Math.max(0, 5000 - subtotal))} to go</span>
                </div>
                <div className="h-1 bg-gray-200 dark:bg-dark-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gold rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (subtotal / 5000) * 100)}%` }}
                  />
                </div>
              </div>
            )}
            <div className="border-t border-gray-200 dark:border-dark-border pt-3.5 flex justify-between font-semibold text-base">
              <span>Total</span><span>{formatPrice(total)}</span>
            </div>
          </div>
          <Link
            to="/checkout"
            className="block w-full bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 text-center mt-7 shadow-luxe"
          >
            Proceed to Checkout
          </Link>
          <Link
            to="/shop"
            className="block text-center text-[12px] font-semibold uppercase tracking-[0.18em] text-secondary hover:text-primary dark:hover:text-white mt-4 transition-colors link-luxe"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
