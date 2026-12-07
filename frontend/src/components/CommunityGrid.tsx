import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Instagram, Heart, ArrowUpRight } from 'lucide-react'

const tiles = [
  { img: 'https://images.unsplash.com/photo-1490481651871-ab68de21810c?w=500&q=80', likes: '2.4K' },
  { img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80', likes: '1.8K' },
  { img: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500&q=80', likes: '3.1K' },
  { img: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500&q=80', likes: '5.2K' },
  { img: 'https://images.unsplash.com/photo-1542291026-7eec264c21ff?w=500&q=80', likes: '986' },
  { img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80', likes: '1.2K' },
]

export default function CommunityGrid() {
  return (
    <section className="bg-white dark:bg-[#0a0a0b] py-20 md:py-28 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 md:mb-14">
          <div>
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="text-[11px] uppercase tracking-luxe text-gold mb-3"
            >
              From Our Community
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-4xl md:text-6xl font-medium leading-[1.05] tracking-tight text-balance"
            >
              Worn & <span className="italic">Loved</span>
            </motion.h2>
          </div>
          <Link
            to="/shop"
            className="group hidden md:inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] link-luxe"
          >
            Share yours with <span className="text-gold">#LUXELook</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {tiles.map((tile, i) => (
            <motion.a
              key={i}
              href="#"
              onClick={(e) => e.preventDefault()}
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-surface dark:bg-[#1c1c1f]"
            >
              <img
                src={tile.img}
                alt="LUXE community"
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-[1.1s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
              {/* Gold overlay on hover */}
              <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex flex-col items-center justify-center gap-3">
                <div className="flex items-center gap-2 text-white">
                  <Heart className="w-5 h-5" />
                  <span className="text-sm font-medium">{tile.likes}</span>
                </div>
                <Instagram className="w-5 h-5 text-gold" />
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  )
}
