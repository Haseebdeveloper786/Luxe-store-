import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Star, Quote, ArrowLeft, ArrowRight } from 'lucide-react'
import { cn } from '../lib/utils'

const testimonials = [
  {
    quote: 'The blazer fit so perfectly that I stopped wearing every other jacket I own. This is the standard I now expect from every brand.',
    name: 'Ayesha R.',
    role: 'Customer since 2024 · Karachi',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df3?w=120&q=70',
  },
  {
    quote: 'Ordered on Tuesday, wearing it at a wedding on Thursday. The packaging alone felt like opening a gift. Flawless from start to finish.',
    name: 'Hamza K.',
    role: 'Verified buyer · Lahore',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=70',
  },
  {
    quote: 'The watch arrived better than the photos. Gold detailing, the weight of the piece — you feel the difference. My second order was the belt set.',
    name: 'Sana M.',
    role: 'Repeat customer · Islamabad',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1438761621320-367a28b5f28b?w=120&q=70',
  },
  {
    quote: 'I hesitated because of the price. Then I realized — I already buy five cheap pairs that die in a year. This one is better in every way.',
    name: 'Bilal A.',
    role: 'Customer · Faisalabad',
    rating: 4,
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f4d?w=120&q=70',
  },
]

export default function Testimonials() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setIndex((i) => (i + 1) % testimonials.length), 5200)
    return () => clearInterval(t)
  }, [paused])

  const active = testimonials[index]
  const prev = () => setIndex((i) => (i - 1 + testimonials.length) % testimonials.length)
  const next = () => setIndex((i) => (i + 1) % testimonials.length)

  return (
    <section
      className="relative overflow-hidden bg-white dark:bg-[#0a0a0b] py-20 md:py-32 px-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Oversized quote mark */}
      <div aria-hidden="true" className="absolute top-6 left-1/2 -translate-x-1/2 text-outline text-gray-200 dark:text-[#1c1c1f] font-display text-[20rem] leading-none select-none pointer-events-none">
        &ldquo;
      </div>

      <div className="relative max-w-3xl mx-auto text-center">
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-8">What they say</p>

        <div className="relative min-h-[280px] md:min-h-[240px]">
          <AnimatePresence mode="wait">
            <motion.figure
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <Quote className="w-6 h-6 text-gold mx-auto mb-6 -rotate-180" aria-hidden="true" />
              <blockquote className="font-display text-2xl md:text-[2rem] font-medium leading-snug tracking-tight text-primary dark:text-white text-balance">
                {active.quote}
              </blockquote>
              <figcaption className="mt-8 flex flex-col items-center gap-3">
                <div className="flex gap-0.5" aria-label={`${active.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={cn('w-4 h-4', i < active.rating ? 'fill-gold text-gold' : 'text-gray-300 dark:text-dark-border')} />
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={active.avatar}
                    alt={active.name}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-gold/40"
                  />
                  <div className="text-left">
                    <p className="text-sm font-semibold text-primary dark:text-white">{active.name}</p>
                    <p className="text-[11px] text-secondary uppercase tracking-[0.14em]">{active.role}</p>
                  </div>
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        {/* Controls */}
        <div className="mt-10 flex items-center justify-center gap-5">
          <button
            onClick={prev}
            aria-label="Previous testimonial"
            className="w-10 h-10 rounded-full border border-gray-300 dark:border-dark-border flex items-center justify-center text-secondary hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`Go to testimonial ${i + 1}`}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-500',
                  i === index ? 'w-8 bg-gold' : 'w-1.5 bg-gray-300 dark:bg-dark-border hover:bg-gold/50'
                )}
              />
            ))}
          </div>
          <button
            onClick={next}
            aria-label="Next testimonial"
            className="w-10 h-10 rounded-full border border-gray-300 dark:border-dark-border flex items-center justify-center text-secondary hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  )
}
