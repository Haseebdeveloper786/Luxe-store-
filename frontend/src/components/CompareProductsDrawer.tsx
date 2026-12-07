import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Check, Minus, ShoppingCart, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCompare } from '../context/CompareContext'
import { useCart } from '../hooks/useCart'
import { useCurrency } from '../context/CurrencyContext'
import { toast } from 'sonner'
import type { Product } from '../types'

export default function CompareProductsDrawer() {
  const { compareProducts, removeFromCompare, clearCompare, isDrawerOpen, closeDrawer } = useCompare()

  if (compareProducts.length === 0 && !isDrawerOpen) return null
  const { addItem } = useCart()
  const { formatPrice } = useCurrency()

  const handleAddToCart = async (product: typeof compareProducts[0]) => {
    const variant = product.variants[0]
    if (!variant) {
      toast.error('No variant available')
      return
    }
    if (variant.inventory_quantity <= 0) {
      toast.error('Out of stock')
      return
    }
    try {
      await addItem(variant.id, 1)
      toast.success('Added to bag', { description: product.name })
    } catch {
      toast.error('Could not add to bag')
    }
  }

  const getSpecValue = (product: typeof compareProducts[0], key: string) => {
    switch (key) {
      case 'name':
        return product.name
      case 'price':
        const variant = product.variants[0]
        return variant ? formatPrice(variant.price) : 'N/A'
      case 'description':
        return product.short_description || '—'
      case 'colors':
        return product.variants.map(v => v.color).join(', ') || '—'
      case 'sizes':
        return product.variants.map(v => v.size).join(', ') || '—'
      case 'fabric':
        return product.fabric || '—'
      case 'care':
        return product.care_instructions || '—'
      default:
        return '—'
    }
  }

  const specs = [
    { key: 'name', label: 'Product' },
    { key: 'price', label: 'Price' },
    { key: 'description', label: 'Description' },
    { key: 'colors', label: 'Available Colors' },
    { key: 'sizes', label: 'Available Sizes' },
    { key: 'fabric', label: 'Fabric' },
    { key: 'care', label: 'Care Instructions' },
  ]

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50"
            onClick={closeDrawer}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 z-[51] w-full max-w-4xl bg-white dark:bg-[#151517] shadow-luxe-lg flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-dark-border sticky top-0 bg-white dark:bg-[#151517] z-10">
              <div className="leading-none">
                <p className="text-[10px] uppercase tracking-luxe text-gold mb-1.5">Side by side</p>
                <h2 id="compare-title" className="font-display text-xl font-medium tracking-tight text-primary dark:text-white">
                  Compare ({compareProducts.length}/{3})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={clearCompare}
                  disabled={compareProducts.length === 0}
                  className="text-sm text-secondary hover:text-primary disabled:opacity-50 font-medium"
                >
                  Clear All
                </button>
                <button
                  onClick={closeDrawer}
                  className="p-2 rounded-full hover:bg-surface transition-colors"
                  aria-label="Close compare drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Products Row */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              {compareProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-secondary">
                  <div className="w-20 h-20 rounded-full bg-surface dark:bg-[#1c1c1f] shadow-luxe flex items-center justify-center mb-4">
                    <Check className="w-8 h-8 text-gold" />
                  </div>
                  <p className="font-display text-xl font-medium tracking-tight text-primary dark:text-white mb-2">No products to compare</p>
                  <p className="text-sm max-w-xs">Add up to 3 pieces to compare their details side by side.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead>
                      <tr>
                        <th className="text-left py-3 px-2 font-medium text-[11px] uppercase tracking-[0.14em] text-secondary border-b border-gray-200 dark:border-dark-border">Specifications</th>
                        {compareProducts.map((product) => (
                          <th key={product.id} className="text-center py-3 px-2 border-b border-gray-200 dark:border-dark-border relative">
                            <div className="flex flex-col items-center gap-3">
                              <button
                                onClick={() => removeFromCompare(product.id)}
                                className="absolute top-2 right-2 p-1 rounded-full hover:bg-surface dark:hover:bg-[#1c1c1f] text-secondary hover:text-red-500 transition-colors"
                                aria-label={`Remove ${product.name}`}
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <Link to={`/product/${product.slug}`} className="block">
                                <div className="aspect-square w-32 h-32 mx-auto mb-3 rounded-2xl overflow-hidden bg-gray-100 dark:bg-[#1c1c1f]">
                                  {product.images[0] && (
                                    <img
                                      src={product.images[0].url}
                                      alt={product.name}
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <p className="font-display font-medium text-sm tracking-tight text-primary dark:text-white line-clamp-2">{product.name}</p>
                              </Link>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleAddToCart(product)}
                                  className="flex-1 bg-ink text-white dark:bg-white dark:text-ink py-2.5 px-4 rounded-full text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-gold hover:text-white transition-all duration-300 flex items-center justify-center gap-1.5"
                                >
                                  <ShoppingCart className="w-4 h-4" />
                                  Add to Bag
                                </button>
                              </div>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {specs.map((spec) => (
                        <tr key={spec.key} className="border-b border-border/50">
                          <td className="py-3 px-2 font-medium text-secondary bg-gray-50/50 sticky left-0 z-10">
                            {spec.label}
                          </td>
                          {compareProducts.map((product) => (
                            <td key={product.id} className="py-3 px-2 text-center text-sm text-primary">
                              {getSpecValue(product, spec.key)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            {compareProducts.length > 0 && (
              <div className="p-4 border-t border-border bg-gray-50/50 flex flex-col sm:flex-row gap-3 justify-end">
                <button
                  onClick={clearCompare}
                  className="flex-1 sm:w-auto py-3 px-6 rounded-full text-sm font-medium text-secondary border border-border hover:bg-surface hover:text-primary transition-colors"
                >
                  Clear All
                </button>
                <button
                  onClick={closeDrawer}
                  className="flex-1 sm:w-auto py-3 px-6 rounded-full text-sm font-medium bg-primary text-white hover:bg-black transition-colors"
                >
                  Done
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}