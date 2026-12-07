import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Mail, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { toast } from 'sonner'
import { cn } from '../lib/utils'

export default function NewsletterPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const navigate = useNavigate()

  useEffect(() => {
    // Check if already subscribed or dismissed
    const dismissed = localStorage.getItem('newsletter_dismissed')
    const subscribed = localStorage.getItem('newsletter_subscribed')
    if (dismissed || subscribed) return

    // Show after 30 seconds
    const timer = setTimeout(() => {
      setIsOpen(true)
    }, 30_000)

    // Also show on exit intent (mouse leaves viewport top)
    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) {
        setIsOpen(true)
      }
    }

    document.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('mouseleave', handleMouseLeave)
    }
  }, [])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || state === 'sending' || state === 'done') return
    setState('sending')
    try {
      await api.post('/newsletter/subscribe', { email: email.trim().toLowerCase() })
      setState('done')
      localStorage.setItem('newsletter_subscribed', 'true')
      toast.success('You are on the list. Welcome to LUXE.')
      setTimeout(() => setIsOpen(false), 2000)
    } catch {
      setState('idle')
      toast.error('Could not subscribe — please try again.')
    }
  }

  const handleDismiss = () => {
    setIsOpen(false)
    localStorage.setItem('newsletter_dismissed', 'true')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm"
            onClick={handleDismiss}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[51] w-full max-w-md mx-4 bg-white rounded-2xl shadow-2xl ring-1 ring-black/5 overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="newsletter-title"
          >
            <div className="relative p-8">
              <button
                onClick={handleDismiss}
                className="absolute top-4 right-4 p-1.5 rounded-full text-secondary hover:text-primary hover:bg-surface transition-colors"
                aria-label="Close newsletter popup"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-6">
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-accent/10 ring-1 ring-accent/20 flex items-center justify-center">
                  <Sparkles className="w-7 h-7 text-accent" />
                </div>
                <h2 id="newsletter-title" className="text-2xl font-semibold text-primary mb-2">Join the LUXE Circle</h2>
                <p className="text-secondary text-sm leading-relaxed">
                  First access to new arrivals, private sales, and styling notes. No noise — just the good stuff.
                </p>
              </div>

              {state === 'done' ? (
                <div className="text-center py-4">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-600 text-xl">✓</span>
                  </div>
                  <p className="text-sm text-green-700 font-medium">You're on the list! Check your inbox.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your email address"
                      className="w-full pl-12 pr-4 py-3.5 bg-surface border border-gray-200 rounded-xl text-sm placeholder:text-secondary focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={state === 'sending'}
                    className={cn(
                      'w-full py-3.5 rounded-xl font-semibold text-sm transition-colors',
                      state === 'sending'
                        ? 'bg-dark/50 text-white/70 cursor-not-allowed'
                        : 'bg-dark text-white hover:bg-black'
                    )}
                  >
                    {state === 'sending' ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Subscribing…
                      </span>
                    ) : (
                      'Subscribe'
                    )}
                  </button>
                  <p className="text-center text-[11px] text-secondary">
                    By subscribing you agree to our <a href="/info/privacy" className="underline hover:text-primary">Privacy Policy</a>. Unsubscribe anytime.
                  </p>
                </form>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}