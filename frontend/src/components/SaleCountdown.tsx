import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Timer, Percent } from 'lucide-react'

function getTimeLeft(target: number) {
  const diff = Math.max(0, target - Date.now())
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const s = Math.floor((diff % 60_000) / 1000)
  return { h, m, s, done: diff === 0 }
}

// Countdown targets the next local midnight so the sale is always "live".
function nextMidnight() {
  const d = new Date()
  d.setHours(24, 0, 0, 0)
  return d.getTime()
}

export default function SaleCountdown() {
  const [target, setTarget] = useState<number>(nextMidnight())
  const [t, setT] = useState(() => getTimeLeft(target))

  useEffect(() => {
    const id = setInterval(() => {
      setT(getTimeLeft(target))
    }, 1000)
    return () => clearInterval(id)
  }, [target])

  useEffect(() => {
    // roll to the next day once it hits zero
    if (t.done) {
      const n = nextMidnight()
      setTarget(n)
      setT(getTimeLeft(n))
    }
  }, [t.done])

  const pad = (n: number) => String(n).padStart(2, '0')
  const cells = [
    { label: 'Hrs', value: pad(t.h) },
    { label: 'Min', value: pad(t.m) },
    { label: 'Sec', value: pad(t.s) },
  ]

  return (
    <motion.section
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      className="bg-dark text-white"
    >
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8 flex flex-col md:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-accent/20 ring-1 ring-accent/40 flex items-center justify-center shrink-0">
            <Percent className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/50">Flash Sale</p>
            <p className="text-lg md:text-xl font-semibold">
              Up to 40% off — ends tonight
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {cells.map((c, i) => (
              <div key={c.label} className="flex items-center gap-2">
                <div className="bg-white/10 ring-1 ring-white/15 rounded-xl px-3 py-2 text-center min-w-[56px]">
                  <div className="text-2xl font-semibold tabular-nums leading-none">{c.value}</div>
                  <div className="text-[10px] uppercase tracking-widest text-white/50 mt-1">{c.label}</div>
                </div>
                {i < cells.length - 1 && <span className="text-white/40 text-lg">:</span>}
              </div>
            ))}
          </div>
          <Link
            to="/shop?sort=price_asc"
            className="hidden sm:inline-flex items-center gap-2 bg-white text-dark px-5 py-3 rounded-full text-sm font-semibold hover:bg-white/90 transition-colors"
          >
            <Timer className="w-4 h-4" />
            Shop the Sale
          </Link>
        </div>
      </div>
    </motion.section>
  )
}
