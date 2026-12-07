import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { HeroSlider } from '../components/ImageGallery'
import ProductCard from '../components/ProductCard'
import RecentlyViewed from '../components/RecentlyViewed'
import SaleCountdown from '../components/SaleCountdown'
import LuxuryStats from '../components/LuxuryStats'
import Testimonials from '../components/Testimonials'
import CommunityGrid from '../components/CommunityGrid'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import { cn } from '../lib/utils'
import type { HeroBanner, Product } from '../types'
import { toast } from 'sonner'
import { ArrowUpRight } from 'lucide-react'

/* ── Marquee strip ─────────────────────────────────── */
const marqueeItems = [
  'New Season · 2026',
  'Complimentary Shipping Over Rs. 5,000',
  'Crafted in Limited Runs',
  'Elevated Everyday Essentials',
  'WELCOME10 — 10% Off Your First Order',
]

function Marquee() {
  const row = [...marqueeItems, ...marqueeItems]
  return (
    <div className="bg-ink text-white/70 py-3.5 overflow-hidden select-none" aria-hidden="true">
      <div className="marquee-track">
        {row.map((item, i) => (
          <span key={i} className="flex items-center whitespace-nowrap text-[11px] uppercase tracking-[0.3em] font-medium">
            <span className="mx-6">{item}</span>
            <span className="text-gold">✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ── Section heading (editorial) ───────────────────── */
function SectionHeading({ eyebrow, title, cta }: { eyebrow: string; title: string; cta?: { label: string; to: string } }) {
  return (
    <div className="flex items-end justify-between mb-10 md:mb-14">
      <div>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-[11px] uppercase tracking-luxe text-gold mb-3"
        >
          {eyebrow}
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl md:text-6xl font-medium leading-[1.05] tracking-tight text-balance"
        >
          {title}
        </motion.h2>
      </div>
      {cta && (
        <Link
          to={cta.to}
          className="group hidden md:inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-primary dark:text-white link-luxe mb-2"
        >
          {cta.label}
          <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      )}
    </div>
  )
}

/* ── The Lookbook — editorial collage ──────────────── */
function Lookbook() {
  const panels = [
    {
      tag: 'No. 01',
      title: 'The Tailored Line',
      sub: 'Sharp silhouettes, soft hands',
      img: 'https://images.unsplash.com/photo-1490481651871-ab68de21810c?w=900&q=80',
      span: 'md:col-span-2 md:row-span-2',
      tall: 'aspect-[4/5] md:aspect-auto',
    },
    {
      tag: 'No. 02',
      title: 'Quiet Luxury',
      sub: 'Details that speak softly',
      img: 'https://images.unsplash.com/photo-1445262517164-5a61172a99f6?w=700&q=80',
      span: 'md:col-span-1 md:row-span-1',
      tall: 'aspect-[4/5]',
    },
    {
      tag: 'No. 03',
      title: 'After Dark',
      sub: 'Evening, elevated',
      img: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80',
      span: 'md:col-span-1 md:row-span-1',
      tall: 'aspect-[4/5]',
    },
  ]
  return (
    <section className="py-20 md:py-32 px-4 bg-cream dark:bg-[#0d0d0f]">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between mb-10 md:mb-14">
          <div>
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-[11px] uppercase tracking-luxe text-gold mb-3"
            >
              In Residence
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl md:text-6xl font-medium leading-[1.05] tracking-tight text-balance"
            >
              The Lookbook
            </motion.h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 auto-rows-[280px] md:auto-rows-[220px]">
          {panels.map((p, i) => (
            <motion.div
              key={p.tag}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={cn('relative overflow-hidden rounded-2xl group', p.span, p.tall)}
            >
              <img
                src={p.img}
                alt={p.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-500" />
              <div className="absolute top-4 left-4 text-white/80 text-[10px] uppercase tracking-luxe">
                {p.tag}
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-6 translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                <p className="font-display text-2xl md:text-3xl font-medium text-white leading-tight">{p.title}</p>
                <p className="text-white/60 text-[11px] uppercase tracking-[0.2em] mt-1.5">{p.sub}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { data: banners, isLoading: loadingBanners } = useQuery({
    queryKey: ['banners'],
    queryFn: () => api.get<HeroBanner[]>('/banners/public').then(r => r.data),
  })

  const { data: productsData, isLoading: loadingProducts } = useQuery({
    queryKey: ['products', { featured: true, limit: 8 }],
    queryFn: () => api.get('/products?featured=true&limit=8').then(r => r.data.data),
  })

  const { data: newArrivalsData, isLoading: loadingNew } = useQuery({
    queryKey: ['products', { new_arrival: true, limit: 8 }],
    queryFn: () => api.get('/products?new_arrival=true&limit=8').then(r => r.data.data),
  })

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubmitting(true)
    try {
      await api.post('/newsletter/subscribe', { email: email.trim().toLowerCase() })
      toast.success('Subscribed successfully!')
      setEmail('')
    } catch {
      toast.error('Failed to subscribe')
    } finally {
      setSubmitting(false)
    }
  }

  const heroSlides = [...(banners?.filter(b => b.is_active) ?? [])].sort((a, b) => a.sort_order - b.sort_order)

  const featuredProducts = (productsData || []).slice(0, 8) as Product[]
  const newProducts = (newArrivalsData || []).slice(0, 8) as Product[]

  return (
    <div className="bg-white dark:bg-[#0a0a0b]">
      <Marquee />

      {/* Hero Slider */}
      {loadingBanners ? (
        <div className="h-[70vh] md:h-[85vh] bg-surface dark:bg-dark-surface skeleton" />
      ) : heroSlides.length > 0 ? (
        <HeroSlider slides={heroSlides.map(b => ({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle || '',
          description: b.description || '',
          ctaText: b.cta_text,
          ctaLink: b.cta_link,
          image_url: b.image_url,
          mobile_image_url: b.mobile_image_url,
          secondary_cta_text: b.secondary_cta_text,
          secondary_cta_link: b.secondary_cta_link,
        }))} />
      ) : (
        <section className="relative h-[70vh] md:h-[88vh] overflow-hidden bg-ink">
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&q=80"
              alt="LUXE Collection"
              className="w-full h-full object-cover opacity-70 animate-kenburns"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/20" />
          </div>
          <div className="relative z-10 h-full flex flex-col items-center justify-center pb-16 px-4 text-center">
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-gold uppercase tracking-luxe text-[11px] md:text-xs mb-6"
            >
              The 2026 Collection
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-white text-5xl md:text-8xl font-medium leading-[1.02] tracking-tight max-w-4xl text-balance"
            >
              Timeless by Design.
              <span className="block italic text-white/90">Effortless by Nature.</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.7 }}
              className="text-white/70 text-sm md:text-base max-w-lg mt-6 mb-10 leading-relaxed"
            >
              A curated capsule of elevated essentials — designed in-house,
              produced in limited runs, finished by hand.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7 }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <Link
                to="/shop"
                className="px-10 py-4 bg-white text-ink text-[13px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
              >
                Shop the Collection
              </Link>
              <Link
                to="/shop?new=true"
                className="px-10 py-4 border border-white/40 text-white text-[13px] font-semibold uppercase tracking-[0.18em] rounded-full hover:bg-white hover:text-ink transition-all duration-300 backdrop-blur-sm"
              >
                New Arrivals
              </Link>
            </motion.div>
          </div>
          {/* Scroll cue */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/40"
          >
            <span className="text-[10px] uppercase tracking-luxe">Scroll</span>
            <span className="w-px h-8 bg-gradient-to-b from-white/40 to-transparent" />
          </motion.div>
        </section>
      )}

      {/* Flash Sale Countdown */}
      <SaleCountdown />

      {/* Shop by Category — editorial */}
      <section className="py-20 md:py-28 px-4">
        <div className="max-w-7xl mx-auto">
          <SectionHeading eyebrow="Explore" title="Shop by Category" cta={{ label: 'View All', to: '/shop' }} />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
            {[
              { label: 'Men', sub: 'Tailoring & Essentials', slug: 'men', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80' },
              { label: 'Women', sub: 'Dresses & Layers', slug: 'women', img: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80' },
              { label: 'Watches', sub: 'Timepieces', slug: 'watches', img: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600&q=80' },
              { label: 'Footwear', sub: 'Sneakers & Loafers', slug: 'footwear', img: 'https://images.unsplash.com/photo-1542291026-7eec264c21ff?w=600&q=80' },
            ].map((cat, i) => (
              <motion.div
                key={cat.label}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link to={`/shop?category=${cat.slug}`} className="group block">
                  <div className="relative aspect-[4/5] rounded-2xl overflow-hidden mb-4 bg-surface">
                    <img
                      src={cat.img}
                      alt={cat.label}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />
                    <div className="absolute bottom-0 left-0 right-0 p-5 flex items-end justify-between">
                      <div>
                        <p className="text-white font-display text-2xl md:text-3xl font-medium">{cat.label}</p>
                        <p className="text-white/60 text-[11px] uppercase tracking-[0.2em] mt-1">{cat.sub}</p>
                      </div>
                      <span className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md ring-1 ring-white/25 flex items-center justify-center text-white group-hover:bg-white group-hover:text-ink transition-all duration-300">
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="py-16 md:py-24 bg-surface dark:bg-[#111113]">
        <div className="max-w-7xl mx-auto px-4">
          <SectionHeading eyebrow="Loved by many" title="Best Sellers" cta={{ label: 'View All', to: '/shop?bestseller=true' }} />
          {loadingProducts ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="skeleton rounded-2xl aspect-[3/4]" />
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.map((product: Product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-secondary">No featured products available.</p>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4">
          <SectionHeading eyebrow="Just landed" title="New Arrivals" cta={{ label: 'View All', to: '/shop?new=true' }} />
          {loadingNew ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="skeleton rounded-2xl aspect-[3/4]" />
              ))}
            </div>
          ) : newProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {newProducts.map((product: Product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-secondary">No new arrivals available.</p>
          )}
        </div>
      </section>

      {/* Luxury Stats — animated counters */}
      <LuxuryStats />

      {/* Editorial Split Banner */}
      <section className="bg-white dark:bg-[#0a0a0b]">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-2">
          <div className="relative min-h-[340px] lg:min-h-[640px] overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de21810c?w=1400&q=80"
              alt="The Atelier Edit"
              className="absolute inset-0 w-full h-full object-cover animate-kenburns"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/10" />
          </div>
          <div className="flex items-center bg-ink text-white">
            <div className="px-8 py-14 md:px-16 md:py-24 lg:pl-24 max-w-xl">
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-[11px] uppercase tracking-luxe text-gold mb-6"
              >
                The Atelier Edit
              </motion.p>
              <motion.h3
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1, duration: 0.8 }}
                className="font-display text-4xl md:text-6xl font-medium leading-[1.05] tracking-tight mb-7 text-balance"
              >
                Timeless Pieces.<br />
                <span className="italic">Modern Living.</span>
              </motion.h3>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="text-white/55 leading-loose mb-10 text-sm md:text-[15px]"
              >
                A curated capsule of elevated everyday essentials — designed in-house,
                produced in limited runs, and finished by hand. Each piece is chosen
                to live beautifully for years, not seasons.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
              >
                <Link
                  to="/shop?bestseller=true"
                  className="group inline-flex items-center gap-3 border-b border-white/40 pb-2 text-[13px] font-semibold uppercase tracking-[0.2em] hover:border-gold hover:text-gold transition-colors duration-300"
                >
                  Explore the Edit
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Story */}
      <section className="py-24 md:py-36 px-4 bg-surface dark:bg-[#111113]">
        <div className="max-w-3xl mx-auto text-center">
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-[11px] uppercase tracking-luxe text-gold mb-6"
          >
            Our Story
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="font-display text-4xl md:text-6xl font-medium leading-[1.1] tracking-tight text-balance"
          >
            Crafted with Purpose.<br />
            <span className="italic">Designed for You.</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.25 }}
            className="text-lg text-secondary leading-loose max-w-2xl mx-auto mt-8"
          >
            At LUXE, we believe great fashion should be accessible, sustainable, and
            expressive. Every piece is thoughtfully designed and crafted from premium
            materials — ensuring timeless style without compromise.
          </motion.p>
        </div>
      </section>

      {/* The Lookbook — editorial collage */}
      <Lookbook />

      {/* Recently Viewed */}
      <RecentlyViewed />

      {/* Customer Testimonials */}
      <Testimonials />

      {/* From Our Community */}
      <CommunityGrid />

      {/* Newsletter */}
      <section className="py-20 md:py-28 px-4 bg-ink text-white">
        <div className="max-w-2xl mx-auto text-center">
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-[11px] uppercase tracking-luxe text-gold mb-5"
          >
            Join the List
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-display text-3xl md:text-5xl font-medium leading-tight text-balance mb-5"
          >
            Stay in the Loop
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 }}
            className="text-white/50 mb-10 text-sm leading-relaxed"
          >
            First access to new arrivals, private sales, and styling notes. No noise — just the good stuff.
          </motion.p>
          <motion.form
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
            onSubmit={handleSubscribe}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 px-5 py-4 bg-white/5 ring-1 ring-white/15 rounded-full text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-gold transition-all"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-4 bg-gold text-ink text-[13px] font-semibold uppercase tracking-[0.15em] rounded-full hover:bg-white transition-colors disabled:opacity-60"
            >
              {submitting ? 'Joining…' : 'Subscribe'}
            </button>
          </motion.form>
        </div>
      </section>
    </div>
  )
}
