import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Ruler } from 'lucide-react'

interface SizeGuideModalProps {
  open: boolean
  onClose: () => void
}

const CLOTHING_SIZES = [
  { size: 'XS', chest: '34"', waist: '28"', hip: '35"', cm: '86 / 71 / 89' },
  { size: 'S', chest: '36"', waist: '30"', hip: '37"', cm: '91 / 76 / 94' },
  { size: 'M', chest: '38"', waist: '32"', hip: '39"', cm: '97 / 81 / 99' },
  { size: 'L', chest: '40"', waist: '34"', hip: '41"', cm: '102 / 86 / 104' },
  { size: 'XL', chest: '42"', waist: '36"', hip: '43"', cm: '107 / 91 / 109' },
  { size: 'XXL', chest: '44"', waist: '38"', hip: '45"', cm: '112 / 97 / 114' },
]

const FOOTWEAR_SIZES = [
  { size: '40', foot: '25 cm', us: 'US 7' },
  { size: '41', foot: '25.5 cm', us: 'US 7.5' },
  { size: '42', foot: '26 cm', us: 'US 8' },
  { size: '43', foot: '26.5 cm', us: 'US 8.5' },
  { size: '44', foot: '27 cm', us: 'US 9' },
  { size: '45', foot: '27.5 cm', us: 'US 9.5' },
  { size: '46', foot: '28 cm', us: 'US 10' },
]

export default function SizeGuideModal({ open, onClose }: SizeGuideModalProps) {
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
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.25 }}
            className="relative bg-white dark:bg-[#151517] w-full max-w-lg max-h-[85vh] overflow-auto rounded-3xl shadow-luxe-lg p-6 md:p-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <Ruler className="w-5 h-5 text-gold" />
                <h3 className="font-display text-2xl font-medium tracking-tight">Size Guide</h3>
              </div>
              <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface dark:hover:bg-dark-surface transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <h4 className="text-[11px] uppercase tracking-[0.2em] text-gold mb-3">Clothing</h4>
            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-secondary border-b border-gray-200">
                    <th className="py-2 pr-3">Size</th>
                    <th className="py-2 pr-3">Chest</th>
                    <th className="py-2 pr-3">Waist</th>
                    <th className="py-2 pr-3">Hip</th>
                    <th className="py-2">Cm (C/W/H)</th>
                  </tr>
                </thead>
                <tbody>
                  {CLOTHING_SIZES.map(row => (
                    <tr key={row.size} className="border-b border-gray-100 last:border-0">
                      <td className="py-2 pr-3 font-medium">{row.size}</td>
                      <td className="py-2 pr-3">{row.chest}</td>
                      <td className="py-2 pr-3">{row.waist}</td>
                      <td className="py-2 pr-3">{row.hip}</td>
                      <td className="py-2 text-secondary">{row.cm}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h4 className="text-[11px] uppercase tracking-[0.2em] text-gold mb-3 mt-6">Footwear</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-secondary border-b border-gray-200">
                    <th className="py-2 pr-3">EU</th>
                    <th className="py-2 pr-3">Foot length</th>
                    <th className="py-2">US</th>
                  </tr>
                </thead>
                <tbody>
                  {FOOTWEAR_SIZES.map(row => (
                    <tr key={row.size} className="border-b border-gray-100 last:border-0">
                      <td className="py-2 pr-3 font-medium">{row.size}</td>
                      <td className="py-2 pr-3">{row.foot}</td>
                      <td className="py-2">{row.us}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-secondary mt-4">
              Tip: If you're between two sizes, we recommend sizing up for a looser fit. Measurements are approximate.
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
