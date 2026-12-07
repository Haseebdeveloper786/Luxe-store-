import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react'
import { cn } from '../lib/utils'

interface HeroSlide {
  id: string
  title: string
  subtitle: string
  description: string
  ctaText: string
  ctaLink: string
  image_url: string
  mobile_image_url?: string
  secondary_cta_text?: string
  secondary_cta_link?: string
}

interface ImageGalleryProps {
  images: string[]
  productName?: string
}

interface HeroSliderProps {
  slides: HeroSlide[]
}

/* ─────────────────── HERO SLIDER ─────────────────── */

export function HeroSlider({ slides }: HeroSliderProps) {
  const [current, setCurrent] = useState(0)
  const [hovering, setHovering] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (hovering) return
    timerRef.current = setInterval(() => {
      setCurrent(prev => (prev + 1) % slides.length)
    }, 6000)
    return () => clearInterval(timerRef.current!)
  }, [slides.length, hovering])

  if (!slides.length) return null

  const slide = slides[current]
  const internal = slide.ctaLink?.startsWith('/') || slide.ctaLink?.startsWith('#')

  return (
    <section
      className="relative h-[70vh] md:h-[88vh] overflow-hidden bg-ink"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      {/* Crossfading images with Ken Burns */}
      <AnimatePresence initial={false}>
        {slides.map((s, i) => (
          <motion.img
            key={s.id}
            src={s.image_url}
            alt={s.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: i === current ? 0.72 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: 'easeInOut' }}
            className={cn(
              'absolute inset-0 w-full h-full object-cover',
              i === current && 'animate-kenburns'
            )}
          />
        ))}
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-ink/20" />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center pb-14 md:pb-20 px-4 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } } }}
            className="max-w-4xl"
          >
            <motion.p
              variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.7 }}
              className="text-gold uppercase tracking-luxe text-[11px] md:text-xs mb-5"
            >
              {slide.subtitle}
            </motion.p>
            <motion.h1
              variants={{ hidden: { opacity: 0, y: 36 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.16, 1] }}
              className="font-display text-white text-5xl md:text-8xl font-medium leading-[1.02] tracking-tight text-balance"
            >
              {slide.title}
            </motion.h1>
            {slide.description && (
              <motion.p
                variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.7 }}
                className="text-white/65 text-sm md:text-base max-w-lg mx-auto mt-5 mb-9 leading-relaxed"
              >
                {slide.description}
              </motion.p>
            )}
            <motion.div
              variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.7 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              {internal ? (
                <>
                  <a href={slide.ctaLink} className="px-9 py-4 bg-white text-ink text-[13px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
                    {slide.ctaText}
                  </a>
                  {slide.secondary_cta_text && (
                    <a href={slide.secondary_cta_link || '#'} className="px-9 py-4 border border-white/40 text-white text-[13px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-white hover:text-ink transition-all duration-300 backdrop-blur-sm">
                      {slide.secondary_cta_text}
                    </a>
                  )}
                </>
              ) : (
                <>
                  <a href={slide.ctaLink} target={slide.ctaLink.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="px-9 py-4 bg-white text-ink text-[13px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
                    {slide.ctaText}
                  </a>
                </>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Slide counter */}
      <div className="absolute bottom-8 right-6 md:right-10 z-20 flex items-baseline gap-2 text-white/60 select-none">
        <span className="font-display text-2xl text-white">{String(current + 1).padStart(2, '0')}</span>
        <span className="text-xs tracking-widest">/ {String(slides.length).padStart(2, '0')}</span>
      </div>

      {/* Prev / Next */}
      <button
        onClick={() => setCurrent(prev => (prev - 1 + slides.length) % slides.length)}
        aria-label="Previous slide"
        className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-12 md:h-12 bg-white/10 backdrop-blur-md ring-1 ring-white/20 rounded-full flex items-center justify-center text-white hover:bg-white hover:text-ink transition-all duration-300 hidden md:flex"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        onClick={() => setCurrent(prev => (prev + 1) % slides.length)}
        aria-label="Next slide"
        className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-12 md:h-12 bg-white/10 backdrop-blur-md ring-1 ring-white/20 rounded-full flex items-center justify-center text-white hover:bg-white hover:text-ink transition-all duration-300 hidden md:flex"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Mobile dots */}
      <div className="absolute bottom-8 left-0 right-0 z-20 flex justify-center gap-2 md:hidden">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={cn(
              'h-1.5 rounded-full transition-all duration-500',
              i === current ? 'w-8 bg-gold' : 'w-1.5 bg-white/40'
            )}
          />
        ))}
      </div>

      {/* Progress bar (desktop) */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-40 hidden md:flex gap-1.5 z-20">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Go to slide ${i + 1}`}
            className="flex-1 h-[3px] rounded-full overflow-hidden bg-white/15"
          >
            {i < current && <span className="block h-full w-full bg-gold/60" />}
            {i === current && (
              <motion.span
                key={`bar-${slide.id}`}
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 6, ease: 'linear' }}
                className="block h-full bg-gold"
              />
            )}
          </button>
        ))}
      </div>
    </section>
  )
}

/* ─────────────────── IMAGE GALLERY ─────────────────── */

export function ImageGallery({ images, productName = 'Product' }: ImageGalleryProps) {
  const [selected, setSelected] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  if (!images.length) {
    return <div className="aspect-square bg-gray-100 rounded-xl" />
  }

  return (
    <div className="space-y-4">
      {/* Main Image */}
      <div
        className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100 cursor-zoom-in group"
        onClick={() => setLightbox(true)}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={selected}
            src={images[selected]}
            alt={`${productName} view ${selected + 1}`}
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full h-full object-cover"
          />
        </AnimatePresence>
        <span className="absolute top-3 right-3 w-9 h-9 bg-white/90 backdrop-blur-md rounded-full flex items-center justify-center text-primary shadow-luxe opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="w-4 h-4" />
        </span>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
            onClick={() => setLightbox(false)}
          >
            <motion.img
              key={selected}
              src={images[selected]}
              alt={productName}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="max-h-[80vh] max-w-full object-contain rounded-lg"
              onClick={e => e.stopPropagation()}
            />
            <button
              onClick={() => { setSelected(s => (s + 1) % images.length); setLightbox(false) }}
              className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-white hover:bg-white hover:text-ink transition-all"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            <button
              onClick={() => { setSelected(s => (s - 1 + images.length) % images.length); setLightbox(false) }}
              className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-white hover:bg-white hover:text-ink transition-all"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50 text-xs tracking-[0.3em] uppercase">
              {selected + 1} / {images.length}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thumbnails */}
      <div className="flex gap-2.5 overflow-x-auto pb-2">
        {images.map((url, idx) => (
          <button
            key={idx}
            onClick={() => setSelected(idx)}
            aria-label={`View image ${idx + 1}`}
            className={cn(
              'flex-shrink-0 w-20 h-24 rounded-xl overflow-hidden ring-2 transition-all duration-300',
              selected === idx
                ? 'ring-gold shadow-luxe'
                : 'ring-transparent opacity-60 hover:opacity-100 hover:ring-border'
            )}
          >
            <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────── SKELETON ─────────────────── */

export function CardSkeleton() {
  return (
    <div className="skeleton rounded-2xl aspect-[3/4]" />
  )
}
