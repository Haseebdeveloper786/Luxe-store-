import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import api from '../../lib/api'
import Input from '../../components/ui/Input'
import { Check } from 'lucide-react'

const forgotSchema = z.object({
  email: z.string().email('Invalid email'),
})

type FormData = z.infer<typeof forgotSchema>

export default function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(forgotSchema),
  })

  const resetMutation = useMutation({
    mutationFn: (data: { email: string }) => api.post('/auth/forgot-password', data),
    onSuccess: () => setSent(true),
  })

  if (sent) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-surface dark:bg-[#151517] flex items-center justify-center mb-7 shadow-luxe">
            <Check className="w-8 h-8 text-gold" />
          </div>
          <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Almost there</p>
          <h1 className="font-display text-3xl font-medium tracking-tight text-balance text-primary dark:text-white mb-3">Check Your Email</h1>
          <p className="text-secondary mb-9 text-sm leading-relaxed max-w-sm mx-auto">We've sent a password reset link to your email address.</p>
          <Link to="/login" className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
            Back to Sign In
          </Link>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] min-h-[calc(100vh-200px)] flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-9">
          <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Recover access</p>
          <Link to="/" className="font-display text-4xl font-medium tracking-tight text-primary dark:text-white">LUXE</Link>
          <p className="text-secondary mt-3 text-sm">Reset your password</p>
        </div>
        <form onSubmit={handleSubmit((d) => resetMutation.mutate(d))} className="space-y-5">
          <Input {...register('email')} label="Email" type="email" error={errors.email?.message} />
          <button type="submit" disabled={isSubmitting || resetMutation.isPending} className="w-full bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-luxe">
            {resetMutation.isPending ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
        <p className="mt-7 text-center text-sm text-secondary">
          <Link to="/login" className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">Back to Sign In</Link>
        </p>
      </motion.div>
    </div>
  )
}
