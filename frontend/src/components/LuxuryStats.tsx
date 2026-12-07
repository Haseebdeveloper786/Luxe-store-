import { useCountUp } from '../hooks/useCountUp'
import { motion } from 'framer-motion'

const stats = [
  { end: 25, suffix: 'K+', label: 'Happy Customers', note: 'across 40+ cities' },
  { end: 4.9, suffix: '★', label: 'Average Rating', note: 'from 12,400 reviews', decimals: 1 },
  { end: 120, suffix: '+', label: 'Artisan Designs', note: 'crafted in limited runs' },
  { end: 30, suffix: '', label: 'Day Returns', note: 'no questions asked' },
]

function StatItem({ stat, index }: { stat: typeof stats[number]; index: number }) {
  const { ref, value } = useCountUp(stat.end, 1800, stat.decimals ?? 0)
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: index * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative text-center px-6 py-8 md:py-12"
    >
      <p className="font-display text-5xl md:text-6xl font-medium text-white tracking-tight tabular-nums">
        <span ref={ref}>{value.toFixed(stat.decimals ?? 0)}</span>
        <span className="text-gold">{stat.suffix}</span>
      </p>
      <p className="mt-4 text-[11px] uppercase tracking-[0.22em] text-white/60">{stat.label}</p>
      <p className="mt-1.5 text-xs text-white/35 italic font-display">{stat.note}</p>
    </motion.div>
  )
}

export default function LuxuryStats() {
  return (
    <section className="relative overflow-hidden bg-ink text-white">
      {/* Oversized watermark word */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-outline text-white/[0.06] font-display text-[18vw] leading-none select-none pointer-events-none"
      >
        LUXE
      </div>

      {/* Soft gold glow */}
      <div
        aria-hidden="true"
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-gold/10 blur-[120px] pointer-events-none"
      />

      <div className="relative max-w-7xl mx-auto px-4 py-16 md:py-24 grid grid-cols-2 lg:grid-cols-4 divide-x divide-white/5">
        {stats.map((stat, i) => (
          <StatItem key={stat.label} stat={stat} index={i} />
        ))}
      </div>
    </section>
  )
}
