import React, { createContext, useContext, useState, useEffect } from 'react'
import type { Product } from '../types'

type CompareProduct = Pick<Product, 'id' | 'name' | 'slug' | 'images' | 'variants' | 'short_description' | 'fabric' | 'care_instructions'>

interface CompareContextType {
  compareProducts: CompareProduct[]
  addToCompare: (product: Product) => void
  removeFromCompare: (productId: string) => void
  clearCompare: () => void
  isInCompare: (productId: string) => boolean
  canAddMore: boolean
  isDrawerOpen: boolean
  openDrawer: () => void
  closeDrawer: () => void
}

const CompareContext = createContext<CompareContextType | undefined>(undefined)

const STORAGE_KEY = 'compare_products'
const MAX_COMPARE = 3

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [compareProducts, setCompareProducts] = useState<CompareProduct[]>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        try {
          return JSON.parse(stored)
        } catch {
          return []
        }
      }
    }
    return []
  })
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(compareProducts))
  }, [compareProducts])

  const isInCompare = (productId: string) => {
    return compareProducts.some(p => p.id === productId)
  }

  const addToCompare = (product: Product) => {
    if (compareProducts.length >= MAX_COMPARE) return
    if (isInCompare(product.id)) return

    const compareProduct: CompareProduct = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      images: product.images,
      variants: product.variants,
      short_description: product.short_description || '',
      fabric: product.fabric,
      care_instructions: product.care_instructions,
    }

    setCompareProducts(prev => [...prev, compareProduct])
    setIsDrawerOpen(true) // Open drawer when adding
  }

  const removeFromCompare = (productId: string) => {
    setCompareProducts(prev => prev.filter(p => p.id !== productId))
  }

  const clearCompare = () => {
    setCompareProducts([])
  }

  const canAddMore = compareProducts.length < MAX_COMPARE

  const openDrawer = () => setIsDrawerOpen(true)
  const closeDrawer = () => setIsDrawerOpen(false)

  return (
    <CompareContext.Provider value={{ compareProducts, addToCompare, removeFromCompare, clearCompare, isInCompare, canAddMore, isDrawerOpen, openDrawer, closeDrawer }}>
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  const context = useContext(CompareContext)
  if (!context) throw new Error('useCompare must be used within a CompareProvider')
  return context
}