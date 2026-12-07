import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function NotFound() {
  return (
    <div className="bg-white dark:bg-[#0a0a0b] min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-4">Lost in the collection</p>
        <h1 className="font-display text-8xl font-medium tracking-tight text-primary dark:text-white mb-2">404</h1>
        <h2 className="text-xl font-medium text-primary dark:text-white mb-3">Page Not Found</h2>
        <p className="text-secondary mb-9 text-sm max-w-sm mx-auto">The page you're looking for doesn't exist or has been moved.</p>
        <Link
          to="/"
          className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
        >
          Back to Home
        </Link>
      </motion.div>
    </div>
  )
}
