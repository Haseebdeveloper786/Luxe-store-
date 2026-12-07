import React, { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageGallery } from '../components/ImageGallery'
import LoadingScreen from '../components/LoadingScreen'
import api from '../lib/api'
import { cn, formatPrice } from '../lib/utils'
import type { Product, Review } from '../types'
import ProductCard from '../components/ProductCard'
import { ShoppingCart, Heart, Truck, RefreshCw, Star, ChevronDown, ChevronUp, ArrowUpRight, ShieldCheck, LogIn, PenLine } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { recordViewed } from '../hooks/useRecentlyViewed'
import RecentlyViewed from '../components/RecentlyViewed'
import SizeGuideModal from '../components/SizeGuideModal'
import { toast } from 'sonner'

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [expandedSection, setExpandedSection] = useState<string | null>('description')
  const [inWishlist, setInWishlist] = useState(false)
  const [showSizeGuide, setShowSizeGuide] = useState(false)
  const [myRating, setMyRating] = useState(0)
  const [myTitle, setMyTitle] = useState('')
  const [myComment, setMyComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [showStickyBar, setShowStickyBar] = useState(false)
  const purchaseRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()
  const { addItem } = useCart()

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.get<Product>(`/products/${slug}`).then(r => r.data),
    enabled: !!slug,
  })

  const { data: relatedProducts } = useQuery({
    queryKey: ['products', 'related', product?.category_slug],
    queryFn: () => api.get(`/products?category=${product?.category_slug || ''}&limit=4`).then(r => r.data.data),
    enabled: !!product?.category_slug,
  })

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', slug],
    queryFn: () => api.get(`/reviews/product/${slug}`).then(r => r.data),
    enabled: !!slug,
  })

  const averageRating = reviewsData?.average_rating ?? 0
  const totalReviews = reviewsData?.total ?? 0

  useEffect(() => {
    const checkWishlist = async () => {
      const token = localStorage.getItem('token')
      if (!token || !product) return
      try {
        const r = await api.get('/wishlist')
        const variantIds = new Set((product as any).variants?.map((v: any) => v.id) || [])
        if (variantIds.size === 0) return
        setInWishlist(r.data.some((item: { product_variant_id: string }) => variantIds.has(item.product_variant_id)))
      } catch {
        // silent
      }
    }
    checkWishlist()
  }, [slug, product])

  useEffect(() => {
    if (product && product.variants.length > 0) {
      if (!selectedColor && product.variants[0]?.color) setSelectedColor(product.variants[0].color)
    }
  }, [product])

  // Track recently viewed
  useEffect(() => {
    if (product) recordViewed(product.slug)
  }, [product])

  // Reveal a compact sticky buy bar once the main actions scroll out of view
  useEffect(() => {
    const el = purchaseRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      entries => setShowStickyBar(!entries[0].isIntersecting),
      { threshold: [0, 0.01], rootMargin: '0px 0px -80px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [product])

  const variant = product?.variants.find(v => v.color === selectedColor && v.size === selectedSize)
  const displayPrice = variant?.price || product?.variants[0]?.price || 0
  const displayComparePrice = variant?.compare_at_price || product?.variants[0]?.compare_at_price || 0
  const hasDiscount = displayComparePrice > displayPrice

  const allImages = product?.images.map(img => img.url).filter(Boolean) as string[] || []
  const allColors = [...new Set(product?.variants.map(v => v.color))]
  const sizes = product?.variants.map(v => v.size) || []
  const hasStock = product?.variants.some(v => v.inventory_quantity > 0) || false

  const handleAddToBag = () => {
    if (!variant) {
      toast.error('Please select size and color')
      return
    }
    if (variant.inventory_quantity < quantity) {
      toast.error('Not enough stock available')
      return
    }
    addItem(variant.id, quantity)
    toast.success('Added to bag')
  }

  const handleToggleWishlist = async () => {
    const token = localStorage.getItem('token')
    if (!variant) return
    if (!token) {
      toast.info('Sign in to save items to your wishlist', { description: product?.name })
      localStorage.setItem('redirectAfterLogin', window.location.pathname)
      window.location.href = '/login'
      return
    }
    try {
      if (inWishlist) {
        // Find item id to remove
        const res = await api.get('/wishlist')
        const item = (res.data as any[]).find((i: any) => i.product_variant_id === variant.id)
        if (item) await api.delete(`/wishlist/${item.id}`)
      } else {
        await api.post('/wishlist/add', { product_variant_id: variant.id })
      }
      setInWishlist(prev => !prev)
      queryClient.invalidateQueries({ queryKey: ['wishlist'] })
    } catch {
      // silent
    }
  }

  const handleBuyNow = () => {
    if (!variant) {
      toast.error('Please select size and color')
      return
    }
    localStorage.setItem('quickBuyVariantId', variant.id)
    localStorage.setItem('quickBuyQuantity', String(quantity))
    navigate('/checkout')
  }

  // Rating breakdown from live review data
  const reviewList: Review[] = (reviewsData?.data as Review[] | undefined) ?? []
  const ratingBreakdown = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviewList.filter(r => r.rating === star).length,
  }))

  const handleWriteReview = async () => {
    if (!product) return
    if (myRating === 0) {
      toast.error('Please select your rating')
      return
    }
    setSubmittingReview(true)
    try {
      await api.post('/reviews', {
        product_id: product.id,
        rating: myRating,
        title: myTitle.trim() || undefined,
        comment: myComment.trim() || undefined,
      })
      toast.success('Thank you — your review has been posted')
      setMyRating(0)
      setMyTitle('')
      setMyComment('')
      setShowReviewForm(false)
      await queryClient.invalidateQueries({ queryKey: ['reviews', slug] })
    } catch (err: any) {
      if (err?.response?.status === 401) {
        toast.info('Sign in to share your review')
      } else if (err?.response?.status === 403) {
        toast.error('Only customers who purchased this item can leave a review')
      } else if (err?.response?.status === 400) {
        toast.error('You have already reviewed this product')
      } else {
        toast.error('Could not submit your review. Please try again.')
      }
    } finally {
      setSubmittingReview(false)
    }
  }

  if (isLoading) return <LoadingScreen message="Loading product..." />
  if (!product) return (
    <div className="max-w-7xl mx-auto px-4 py-24 text-center">
      <p className="text-[11px] uppercase tracking-luxe text-gold mb-4">404</p>
      <h1 className="font-display text-3xl md:text-4xl font-medium mb-3">Product not found</h1>
      <Link to="/shop" className="link-luxe text-[13px] font-semibold uppercase tracking-[0.18em] text-gold">Back to Shop</Link>
    </div>
  )

  return (
    <div className="bg-white dark:bg-[#0a0a0b]">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 pt-8">
        <nav className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] text-secondary">
          <Link to="/" className="hover:text-primary dark:hover:text-white transition-colors">Home</Link>
          <span className="text-gold">/</span>
          <Link to="/shop" className="hover:text-primary dark:hover:text-white transition-colors">Shop</Link>
          <span className="text-gold">/</span>
          <span className="text-primary dark:text-white truncate max-w-[180px]">{product.name}</span>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10 md:py-14">
        <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
          {/* Images */}
          <ImageGallery images={allImages} productName={product.name} />

          {/* Info */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="md:pt-4"
          >
            <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">{product.category?.name}</p>
            <h1 className="font-display text-4xl md:text-5xl font-medium leading-[1.08] tracking-tight text-balance text-primary dark:text-white mb-5">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-2xl font-medium tracking-tight">{formatPrice(displayPrice)}</span>
              {hasDiscount && (
                <>
                  <span className="text-base text-secondary line-through">{formatPrice(displayComparePrice)}</span>
                  <span className="text-gold text-xs font-semibold uppercase tracking-wide">
                    −{Math.round(((displayComparePrice - displayPrice) / displayComparePrice) * 100)}%
                  </span>
                </>
              )}
            </div>

            {(averageRating > 0 || totalReviews > 0) && (
              <div className="mb-8">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < Math.round(averageRating) ? 'fill-gold text-gold' : 'text-gray-300 dark:text-gray-600'}`} />
                    ))}
                  </div>
                  <span className="text-sm font-medium text-primary dark:text-white">{averageRating.toFixed(1)}</span>
                </div>
                <button
                  onClick={() => setExpandedSection('reviews')}
                  className="mt-2 text-xs text-secondary underline underline-offset-4 decoration-gold/50 hover:text-gold transition-colors"
                >
                  {totalReviews} verified review{totalReviews === 1 ? '' : 's'}
                </button>
              </div>
            )}

            {/* Color Selector */}
            {allColors.length > 0 && (
              <div className="mb-7">
                <p className="text-[11px] uppercase tracking-[0.2em] text-secondary mb-3.5">
                  Color: <span className="text-primary dark:text-white normal-case tracking-normal text-sm">{selectedColor || 'Select a color'}</span>
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {allColors.map(color => (
                    <button
                      key={color}
                      onClick={() => { setSelectedColor(color); setSelectedSize('') }}
                      className={cn(
                        'w-9 h-9 rounded-full ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#151517] transition-all duration-200',
                        selectedColor === color ? 'ring-gold scale-105 shadow-luxe' : 'ring-transparent hover:ring-gray-300 dark:hover:ring-gray-600'
                      )}
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {sizes.length > 0 && (
              <div className="mb-7">
                <div className="flex items-center justify-between mb-3.5">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-secondary">Size</p>
                  <button
                    className="link-luxe text-[11px] font-semibold uppercase tracking-[0.18em] text-gold"
                    onClick={() => setShowSizeGuide(true)}
                  >
                    Size Guide
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-2">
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
                          'py-2.5 text-[13px] rounded-full border transition-all duration-200 font-medium',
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
                {!selectedColor && <p className="text-xs text-secondary mt-3">Please select a color first</p>}
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-5 mb-8">
              <p className="text-[11px] uppercase tracking-[0.2em] text-secondary">Quantity</p>
              <div className="flex items-center border border-gray-300 dark:border-dark-border rounded-full">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-9 h-9 hover:text-gold transition-colors">−</button>
                <span className="w-9 text-center text-sm font-medium">{quantity}</span>
                <button onClick={() => setQuantity(Math.min(10, quantity + 1))} className="w-9 h-9 hover:text-gold transition-colors">+</button>
              </div>
              <p className="text-xs text-secondary">
                {variant ? `${variant.inventory_quantity} in stock` : hasStock ? `${product.variants.reduce((s, v) => s + v.inventory_quantity, 0)} in stock` : 'Out of stock'}
              </p>
            </div>

            {/* Actions — stacked on mobile, single row on desktop */}
            <div ref={purchaseRef} className="flex flex-col gap-3 sm:flex-row sm:gap-4 mb-9">
              <button
                onClick={handleAddToBag}
                disabled={!variant || !hasStock}
                className="w-full sm:flex-1 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-luxe"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Bag
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!variant || !hasStock}
                className="w-full sm:w-auto px-7 py-4 border border-ink dark:border-white text-ink dark:text-white rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
              <button
                onClick={handleToggleWishlist}
                aria-label="Toggle wishlist"
                className={cn(
                  "w-[52px] h-[52px] shrink-0 self-center sm:self-auto border rounded-full flex items-center justify-center transition-all duration-300",
                  inWishlist
                    ? "border-red-200 bg-red-50 hover:border-red-300"
                    : "border-gray-300 dark:border-dark-border hover:border-gold"
                )}
              >
                <Heart className={cn("w-5 h-5", inWishlist ? "fill-red-500 text-red-500" : "text-gray-600 dark:text-gray-300")} />
              </button>
            </div>

            {/* Quick Info */}
            <div className="space-y-3.5 text-xs text-secondary uppercase tracking-[0.12em]">
              <div className="flex items-center gap-3"><Truck className="w-4 h-4 text-gold" /><span>Complimentary shipping over PKR 5,000</span></div>
              <div className="flex items-center gap-3"><RefreshCw className="w-4 h-4 text-gold" /><span>Easy returns within 14 days</span></div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Expanded Sections */}
      <div className="max-w-4xl mx-auto mb-20 space-y-3 px-4">
        {[
          { id: 'description', label: 'Description' },
          { id: 'fabric', label: 'Fabric & Care' },
          { id: 'reviews', label: 'Reviews' },
        ].map((section, idx, arr) => (
          <div key={section.id} className={cn('border rounded-2xl overflow-hidden transition-colors', idx < arr.length - 1 ? 'border-b-0' : '', 'border-gray-200 dark:border-dark-border')}>
            <button
              onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
              className="w-full flex items-center justify-between px-6 py-5 text-left"
            >
              <span className="text-[13px] font-semibold uppercase tracking-[0.2em] text-primary dark:text-white">{section.label}</span>
              {expandedSection === section.id ? <ChevronUp className="w-5 h-5 text-gold" /> : <ChevronDown className="w-5 h-5 text-gold" />}
            </button>
            {expandedSection === section.id && (
              <div className="px-6 pb-6 text-sm text-secondary leading-relaxed">
                {section.id === 'description' && <p>{product.description || 'No description available.'}</p>}
                {section.id === 'fabric' && (
                  <div className="space-y-3">
                    {product.fabric && <p><strong className="text-primary dark:text-white font-medium">Fabric:</strong> {product.fabric}</p>}
                    {product.care_instructions && <p><strong className="text-primary dark:text-white font-medium">Care Instructions:</strong> {product.care_instructions}</p>}
                  </div>
                )}
                {section.id === 'reviews' && reviewsData && (
                  <div>
                    {/* Rating breakdown */}
                    {totalReviews > 0 && (
                      <div className="flex items-center gap-8 pb-6 mb-6 border-b border-gray-100 dark:border-dark-border">
                        <div>
                          <p className="font-display text-5xl font-medium leading-none text-primary dark:text-white">
                            {averageRating.toFixed(1)}
                          </p>
                          <div className="flex items-center gap-1.5 mt-2">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} className={`w-3.5 h-3.5 ${i < Math.round(averageRating) ? 'fill-gold text-gold' : 'text-gray-300 dark:text-gray-600'}`} />
                            ))}
                          </div>
                          <p className="text-[11px] text-secondary mt-2 uppercase tracking-wider">Based on {totalReviews} review{totalReviews === 1 ? '' : 's'}</p>
                        </div>
                        <div className="flex-1 max-w-xs space-y-1.5">
                          {ratingBreakdown.map(({ star, count }) => (
                            <div key={star} className="flex items-center gap-3">
                              <span className="w-3 text-xs text-secondary tabular-nums">{star}</span>
                              <Star className="w-3 h-3 text-gray-300 dark:text-gray-600" />
                              <div className="flex-1 h-1.5 bg-gray-100 dark:bg-dark-border rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: totalReviews > 0 ? `${(count / totalReviews) * 100}%` : '0%' }}
                                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                                  className="h-full bg-gold rounded-full"
                                />
                              </div>
                              <span className="w-6 text-right text-xs text-secondary tabular-nums">{count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Review list */}
                    {reviewList.length > 0 ? (
                      <div className="space-y-5 mb-6">
                        {reviewList.map((r) => (
                          <div key={r.id} className="border-b border-gray-100 dark:border-dark-border pb-5 last:border-0 last:pb-0">
                            <div className="flex items-center gap-2 mb-1.5">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? 'fill-gold text-gold' : 'text-gray-300 dark:text-gray-600'}`} />
                              ))}
                              {r.is_verified_purchase && (
                                <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold ml-1">
                                  <ShieldCheck className="w-3 h-3" />
                                  Verified
                                </span>
                              )}
                            </div>
                            <div className="flex items-baseline justify-between gap-4">
                              {r.title && <p className="font-medium text-sm text-primary dark:text-white">{r.title}</p>}
                              <span className="text-[11px] text-secondary uppercase tracking-wider shrink-0">{new Date(r.created_at).toLocaleDateString()}</span>
                            </div>
                            {r.comment && <p className="text-sm text-secondary mt-1.5 leading-relaxed">{r.comment}</p>}
                            <p className="text-[11px] text-secondary mt-2.5 flex items-center gap-1.5">
                              <span className="w-6 h-6 rounded-full bg-surface dark:bg-[#1c1c1f] ring-1 ring-gold/30 flex items-center justify-center font-display text-xs text-gold">
                                {r.user_name?.charAt(0).toUpperCase()}
                              </span>
                              {r.user_name}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mb-6 text-sm text-secondary">No reviews yet. Be the first to share your experience.</p>
                    )}

                    {/* Write a Review */}
                    <div className="border-t border-gray-100 dark:border-dark-border pt-6">
                      {!showReviewForm ? (
                        <button
                          onClick={() => {
                            if (localStorage.getItem('token')) {
                              setShowReviewForm(true)
                            } else {
                              toast.info('Sign in to share your review')
                            }
                          }}
                          className="inline-flex items-center gap-2.5 py-3.5 px-6 border border-ink dark:border-white text-ink dark:text-white rounded-full text-[12px] font-semibold uppercase tracking-[0.15em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300"
                        >
                          {localStorage.getItem('token') ? <PenLine className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                          Write a Review
                        </button>
                      ) : (
                        <div className="max-w-xl">
                          <p className="text-[11px] uppercase tracking-luxe text-gold mb-4">Your rating</p>
                          <div className="flex items-center gap-2 mb-5">
                            {[1, 2, 3, 4, 5].map(star => (
                              <button key={star} onClick={() => setMyRating(star)} aria-label={`${star} stars`} className="p-1 transition-transform duration-150 hover:scale-110">
                                <Star className={cn('w-6 h-6 transition-colors duration-200', star <= myRating ? 'fill-gold text-gold' : 'text-gray-300 dark:text-gray-600 hover:text-gold')} />
                              </button>
                            ))}
                            {myRating > 0 && <span className="text-sm text-secondary ml-2">Your rating: {myRating}/5</span>}
                          </div>
                          <input
                            value={myTitle}
                            onChange={e => setMyTitle(e.target.value)}
                            placeholder="Title (optional)"
                            className="w-full px-4 py-3 mb-3 bg-transparent border border-gray-200 dark:border-dark-border rounded-full text-sm placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 transition-all"
                          />
                          <textarea
                            value={myComment}
                            onChange={e => setMyComment(e.target.value)}
                            placeholder="Tell others about your experience…"
                            rows={3}
                            className="w-full px-4 py-3 mb-4 bg-transparent border border-gray-200 dark:border-dark-border rounded-2xl text-sm placeholder-gray-400 dark:placeholder-gray-600 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 transition-all resize-none"
                          />
                          <div className="flex items-center gap-3">
                            <button
                              onClick={handleWriteReview}
                              disabled={submittingReview}
                              className="px-7 py-3.5 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[12px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white dark:hover:bg-gold transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {submittingReview ? 'Submitting…' : 'Submit Review'}
                            </button>
                            <button
                              onClick={() => setShowReviewForm(false)}
                              className="text-[12px] font-semibold uppercase tracking-[0.15em] text-secondary hover:text-primary dark:hover:text-white transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className="border-t border-gray-200 dark:border-dark-border">
          <div className="max-w-7xl mx-auto px-4 py-16 md:py-24">
            <div className="flex items-end justify-between mb-12">
              <div>
                <motion.p
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  className="text-[11px] uppercase tracking-luxe text-gold mb-3"
                >
                  Keep exploring
                </motion.p>
                <motion.h2
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-3xl md:text-5xl font-medium leading-tight tracking-tight text-balance text-primary dark:text-white"
                >
                  You May Also <span className="italic">Love</span>
                </motion.h2>
              </div>
              <Link to="/shop" className="group hidden md:inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-primary dark:text-white link-luxe mb-2">
                All Products
                <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {(relatedProducts as Product[]).slice(0, 4).map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ delay: i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ProductCard product={p} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sticky quick-buy bar — appears when main actions scroll out of view */}
      <AnimatePresence>
        {(showStickyBar && variant) && (
          <motion.div
            initial={{ y: '120%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '120%', opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-100 dark:border-dark-border bg-white/85 dark:bg-[#151517]/85 backdrop-blur-xl"
          >
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3 sm:gap-4">
              {allImages[0] && (
                <img src={allImages[0]} alt={product.name} className="w-11 h-11 rounded-lg object-cover hidden sm:block" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-display text-base md:text-lg text-primary dark:text-white truncate">{product.name}</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-secondary truncate">
                  {selectedColor} {selectedSize && `· ${selectedSize}`} · {quantity}
                </p>
              </div>
              <div className="flex items-center gap-2 md:gap-2.5 text-sm md:text-lg font-medium tracking-tight whitespace-nowrap min-w-0">
                {formatPrice(displayPrice)}
                {hasDiscount && (
                  <span className="hidden md:inline text-xs text-secondary line-through font-normal">{formatPrice(displayComparePrice)}</span>
                )}
              </div>
              <button
                onClick={handleAddToBag}
                disabled={!variant || !hasStock}
                className="px-4 sm:px-6 py-3 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-luxe flex items-center gap-2 shrink-0"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add to Bag
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <RecentlyViewed />

      <SizeGuideModal open={showSizeGuide} onClose={() => setShowSizeGuide(false)} />
    </div>
  )
}
