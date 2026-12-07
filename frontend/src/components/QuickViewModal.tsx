import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ShoppingCart, ChevronDown, Truck, RefreshCw, ArrowDown } from 'lucide-react'
import { cn, formatPrice } from '../lib/utils'
import type { Product } from '../types'
import { useCart } from '../hooks/useCart'
import { toast } from 'sonner'

interface QuickViewModalProps {
  product: Product
  open: boolean
  onClose: () => void
}

export default function QuickViewModal({ product, open, onClose }: QuickViewModalProps) {
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const { addItem } = useCart()

  const allColors = [...new Set(product.variants.map(v => v.color))]
  const sizes = [...new Set(product.variants.map(v => v.size))]
  const hasStock = product.variants.some(v => v.inventory_quantity > 0)

  useEffect(() => {
    if (open) {
      setSelectedColor(product.variants.find(v => v.inventory_quantity > 0)?.color || product.variants[0]?.color || '')
      setSelectedSize('')
      setQuantity(1)
      setActiveImage(0)
    }
  }, [open, product])

  const activeImg =
    product.images[activeImage] ||
    product.images.find(i => i.is_primary) ||
    product.images[0]

  // Lock body scroll + close on Escape while open
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  const variant = product.variants.find(v => v.color === selectedColor && v.size === selectedSize)
  const price = variant?.price || product.variants[0]?.price || 0
  const comparePrice = variant?.compare_at_price || product.variants[0]?.compare_at_price || 0
  const hasDiscount = comparePrice > price

  const handleAdd = () => {
    if (!variant) {
      toast.error('Please select a size')
      return
    }
    if (variant.inventory_quantity < quantity) {
      toast.error('Not enough stock available')
      return
    }
    addItem(variant.id, quantity)
    toast.success('Added to bag', { description: product.name })
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative bg-white dark:bg-[#151517] w-full max-w-4xl max-h-[90vh] overflow-auto rounded-3xl shadow-luxe-lg"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 dark:bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300 shadow-luxe"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid md:grid-cols-2">
              {/* Images */}
              <div className="relative flex flex-col gap-4 p-4 md:p-6 md:rounded-l-3xl bg-surface dark:bg-dark-surface">
                <div className="relative flex-1 min-h-[300px] md:min-h-0 overflow-hidden rounded-xl">
                  {activeImg && (
                    <AnimatePresence mode="popLayout">
                      <motion.img
                        key={activeImg.url}
                        src={activeImg.url}
                        alt={product.name}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </AnimatePresence>
                  )}
                  {product.is_on_sale && (
                    <span className="absolute top-3.5 left-3.5 bg-gold text-ink text-[10px] font-semibold uppercase tracking-[0.18em] px-3.5 py-2 rounded-full shadow-luxe z-10">
                      Sale
                    </span>
                  )}
                </div>
                {product.images.length > 1 && (
                  <div className="flex gap-2.5">
                    {product.images.map((img, i) => (
                      <button
                        key={img.id}
                        onClick={() => setActiveImage(i)}
                        aria-label={`View image ${i + 1}`}
                        className={cn(
                          'relative w-14 h-14 shrink-0 overflow-hidden rounded-lg ring-2 transition-all duration-200',
                          activeImage === i
                            ? 'ring-gold shadow-luxe'
                            : 'ring-transparent opacity-70 hover:opacity-100'
                        )}
                      >
                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-6 md:p-9">
                <p className="text-[11px] uppercase tracking-luxe text-gold mb-2.5">{product.category?.name}</p>
                <h2 className="font-display text-3xl font-medium leading-tight tracking-tight text-balance text-primary dark:text-white mb-3">
                  {product.name}
                </h2>
                <p className="text-secondary text-sm mb-5 leading-relaxed line-clamp-3">{product.short_description}</p>

                <div className="flex items-baseline gap-2.5 mb-7">
                  <span className="text-xl font-medium tracking-tight">{formatPrice(price)}</span>
                  {hasDiscount && (
                    <>
                      <span className="text-sm text-secondary line-through">{formatPrice(comparePrice)}</span>
                      <span className="text-gold text-[11px] font-semibold uppercase tracking-wide">
                        −{Math.round(((comparePrice - price) / comparePrice) * 100)}%
                      </span>
                    </>
                  )}
                </div>

                {/* Color */}
                {allColors.length > 0 && (
                  <div className="mb-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-secondary mb-3">
                      Color: <span className="text-primary dark:text-white normal-case tracking-normal text-sm">{selectedColor || 'Select'}</span>
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {allColors.map(color => (
                        <button
                          key={color}
                          onClick={() => { setSelectedColor(color); setSelectedSize('') }}
                          className={cn(
                            'w-8 h-8 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#151517] transition-all duration-200',
                            selectedColor === color ? 'ring-gold scale-105 shadow-luxe' : 'ring-transparent hover:ring-gray-300 dark:hover:ring-gray-600'
                          )}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Size */}
                {sizes.length > 0 && (
                  <div className="mb-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-secondary mb-3">Size</p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map(size => {
                        const sv = product.variants.find(v => v.size === size && v.color === selectedColor)
                        const isActive = (sv?.inventory_quantity ?? 0) > 0
                        const isSelected = selectedSize === size
                        return (
                          <button
                            key={size}
                            disabled={!isActive}
                            onClick={() => setSelectedSize(size)}
                            className={cn(
                              'min-w-11 px-3 py-2 text-[13px] rounded-full border transition-all duration-200 font-medium',
                              isSelected
                                ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink'
                                : 'border-gray-200 dark:border-dark-border hover:border-ink dark:hover:border-white',
                              !isActive && 'opacity-40 cursor-not-allowed line-through'
                            )}
                          >
                            {size}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Quantity + Add */}
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center border border-gray-300 dark:border-dark-border rounded-full">
                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-4 py-2.5 hover:text-gold transition-colors">−</button>
                    <span className="px-4 text-sm font-medium">{quantity}</span>
                    <button onClick={() => setQuantity(Math.min(10, quantity + 1))} className="px-4 py-2.5 hover:text-gold transition-colors">+</button>
                  </div>
                  <button
                    onClick={handleAdd}
                    disabled={!variant || !hasStock}
                    className="flex-1 bg-ink text-white dark:bg-white dark:text-ink py-3 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-luxe"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Bag
                  </button>
                </div>

                <div className="space-y-3 text-xs text-secondary uppercase tracking-[0.12em]">
                  <div className="flex items-center gap-3"><Truck className="w-4 h-4 text-gold" /><span>Complimentary shipping over PKR 5,000</span></div>
                  <div className="flex items-center gap-3"><RefreshCw className="w-4 h-4 text-gold" /><span>Easy returns within 14 days</span></div>
                </div>

                <Link
                  to={`/product/${product.slug}`}
                  onClick={onClose}
                  className="mt-6 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-gold hover:text-primary dark:hover:text-white link-luxe"
                >
                  View full details <ArrowDown className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
