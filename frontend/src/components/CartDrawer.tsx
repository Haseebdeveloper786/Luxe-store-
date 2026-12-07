import React, { useEffect, useRef } from 'react'
import { useCart } from '../hooks/useCart'
import { cn, formatPrice } from '../lib/utils'
import { X } from 'lucide-react'

export default function CartDrawer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { cart, totalItems, subtotal, removeItem, updateItem, isLoading } = useCart()
  const drawerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const shipping = subtotal >= 5000 ? 0 : 250
  const total = subtotal + shipping

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50" onClick={onClose} />
      )}
      <div
        ref={drawerRef}
        className={cn(
          'fixed top-0 right-0 h-full w-full max-w-md bg-white dark:bg-[#151517] z-50 shadow-luxe-lg transform transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col',
          isOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200 dark:border-dark-border">
          <div>
            <p className="text-[10px] uppercase tracking-luxe text-gold mb-1">Your selection</p>
            <h2 className="font-display text-2xl font-medium tracking-tight">Shopping Bag</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close bag"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface dark:hover:bg-dark-surface hover:text-gold transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="space-y-4 py-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-4 animate-pulse">
                  <div className="w-20 h-24 skeleton rounded-lg" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 skeleton rounded w-3/4" />
                    <div className="h-3 skeleton rounded w-1/2" />
                    <div className="h-4 skeleton rounded w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : !cart?.items.length ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 mx-auto rounded-full bg-surface dark:bg-dark-surface flex items-center justify-center mb-5">
                <svg className="w-7 h-7 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <p className="font-display text-xl text-primary dark:text-white mb-1.5">Your bag is empty</p>
              <p className="text-sm text-secondary mb-6">Discover pieces worth keeping.</p>
              <button
                onClick={onClose}
                className="px-8 py-3.5 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[12px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-colors duration-300"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.items.map(item => {
                const v = item.product_variant
                const img = item.product_image || v?.images?.find((i: any) => i.is_primary)?.url || v?.images?.[0]?.url || ''
                const name = item.product_name || v?.product?.name || 'Product'
                const color = item.color ?? v?.color ?? ''
                const size = item.size ?? v?.size ?? ''
                const price = item.price ?? v?.price ?? 0
                return (
                  <div key={item.id} className="flex gap-4 py-4 border-b border-gray-100 dark:border-dark-border last:border-0">
                    <div className="w-20 h-24 bg-surface dark:bg-dark-surface rounded-xl overflow-hidden flex-shrink-0">
                      {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-base font-medium truncate">{name}</p>
                      <p className="text-xs text-secondary mt-1 uppercase tracking-wider">{[color, size].filter(Boolean).join(' / ')}</p>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center border border-gray-300 dark:border-dark-border rounded-full">
                          <button onClick={() => updateItem(item.id, Math.max(1, item.quantity - 1))} className="px-2.5 py-1.5 text-secondary hover:text-gold transition-colors">−</button>
                          <span className="px-2 text-sm font-medium">{item.quantity}</span>
                          <button onClick={() => updateItem(item.id, item.quantity + 1)} className="px-2.5 py-1.5 text-secondary hover:text-gold transition-colors">+</button>
                        </div>
                        <p className="font-medium text-sm">{formatPrice(price * item.quantity)}</p>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-xs text-secondary hover:text-red-500 mt-3 uppercase tracking-wider transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart?.items.length ? (
          <div className="border-t border-gray-200 dark:border-dark-border px-6 py-5 space-y-4 bg-surface/50 dark:bg-[#111113]">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-secondary"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between text-secondary"><span>Shipping</span><span>{shipping === 0 ? 'Complimentary' : formatPrice(shipping)}</span></div>
              <div className="flex justify-between font-semibold text-base pt-3 border-t border-gray-200 dark:border-dark-border">
                <span>Total</span><span>{formatPrice(total)}</span>
              </div>
            </div>
            <a
              href="/checkout"
              onClick={onClose}
              className="block w-full bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 text-center shadow-luxe"
            >
              Proceed to Checkout
            </a>
            <button
              onClick={onClose}
              className="w-full text-[12px] font-semibold uppercase tracking-[0.18em] text-secondary hover:text-primary dark:hover:text-white py-2 transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        ) : null}
      </div>
    </>
  )
}
