import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import api from '../../lib/api'
import Input from '../../components/ui/Input'
import { Eye, EyeOff, Mail, Phone, Loader2 } from 'lucide-react'
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const loginSchema = z.object({
  email: z.string().optional().refine(val => !val || emailRegex.test(val), {
    message: 'Invalid email',
  }),
  phone: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type FormData = z.infer<typeof loginSchema>

export default function Login() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email')
  const [googleLoading, setGoogleLoading] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, setValue } = useForm<FormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', phone: '', password: '' },
  })

  const password = watch('password')
  const email = watch('email')
  const phone = watch('phone')

  // Auto-switch method when user types in phone or email
  React.useEffect(() => {
    if (phone && !email) setLoginMethod('phone')
    if (email && !phone) setLoginMethod('email')
  }, [email, phone])

  const loginMutation = useMutation({
    mutationFn: (data: FormData) => api.post('/auth/login', {
      email: loginMethod === 'email' ? data.email : undefined,
      phone: loginMethod === 'phone' ? data.phone : undefined,
      password: data.password,
    }),
    onSuccess: (res) => {
      localStorage.setItem('token', res.data.access_token)
      setError('')
      const redirect = localStorage.getItem('redirectAfterLogin') || '/account'
      localStorage.removeItem('redirectAfterLogin')
      navigate(redirect)
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Login failed. Please try again.')
    },
  })

  const googleMutation = useMutation({
    mutationFn: (id_token: string) => api.post('/auth/google', { id_token }),
    onSuccess: (res) => {
      localStorage.setItem('token', res.data.access_token)
      setError('')
      const redirect = localStorage.getItem('redirectAfterLogin') || '/account'
      localStorage.removeItem('redirectAfterLogin')
      navigate(redirect)
    },
    onError: (err: any) => {
      setError(err.response?.data?.detail || 'Google sign-in failed. Please try again.')
    },
    onSettled: () => setGoogleLoading(false),
  })

  const handleGoogleToken = (idToken: string) => {
    setGoogleLoading(true)
    googleMutation.mutate(idToken)
  }
  const googleAuth = useGoogleSignIn(handleGoogleToken)

  const handleGoogleLogin = () => {
    setError('Google sign-in requires VITE_GOOGLE_CLIENT_ID (frontend/.env.local) and GOOGLE_CLIENT_ID (backend/.env).')
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-9">
          <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Welcome back</p>
          <Link to="/" className="font-display text-4xl font-medium tracking-tight text-primary dark:text-white">LUXE</Link>
          <p className="text-secondary mt-3 text-sm">Sign in to your account</p>
        </div>

        {/* Google Sign-In Button */}
        {googleAuth.configured ? (
          <div className="flex justify-center">
            <div ref={googleAuth.ref} />
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || isSubmitting}
            className="w-full flex items-center justify-center gap-3 px-4 py-3.5 border border-gray-200 dark:border-dark-border rounded-full text-[13px] font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-[#151517] hover:border-gold hover:text-gold transition-colors duration-300 disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            {googleLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              'Continue with Google'
            )}
          </button>
        )}

        <div className="relative my-7">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200 dark:border-dark-border" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-[0.18em]">
            <span className="px-4 bg-white dark:bg-[#0a0a0b] text-gray-500">Or continue with</span>
          </div>
        </div>

        <form onSubmit={handleSubmit((data) => loginMutation.mutate(data))} className="space-y-5">
          {error && (
            <div className="bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 p-3.5 rounded-2xl text-sm">{error}</div>
          )}

          {/* Email / Phone Toggle */}
          <div className="flex rounded-full border border-gray-200 dark:border-dark-border bg-surface dark:bg-[#151517] p-1">
            <button
              type="button"
              onClick={() => { setLoginMethod('email'); setValue('phone', ''); setValue('email', ''); }}
              className={`flex-1 py-2.5 px-4 text-[12px] font-semibold uppercase tracking-[0.14em] rounded-full transition-all duration-300 ${
                loginMethod === 'email'
                  ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-luxe'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gold'
              }`}
            >
              <Mail className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Email
            </button>
            <button
              type="button"
              onClick={() => { setLoginMethod('phone'); setValue('email', ''); setValue('phone', ''); }}
              className={`flex-1 py-2.5 px-4 text-[12px] font-semibold uppercase tracking-[0.14em] rounded-full transition-all duration-300 ${
                loginMethod === 'phone'
                  ? 'bg-ink text-white dark:bg-white dark:text-ink shadow-luxe'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gold'
              }`}
            >
              <Phone className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" /> Phone
            </button>
          </div>

          {loginMethod === 'email' ? (
            <Input
              {...register('email')}
              label="Email"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
            />
          ) : (
            <Input
              {...register('phone')}
              label="Phone Number"
              type="tel"
              placeholder="+92 3XX XXXXXXX"
              error={errors.phone?.message}
            />
          )}

          <div className="relative">
            <Input
              {...register('password')}
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              error={errors.password?.message}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-9 text-secondary hover:text-gold transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || googleLoading}
            className="w-full bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 disabled:bg-gray-300 disabled:cursor-not-allowed shadow-luxe"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-7 text-center space-y-3">
          <Link to="/forgot-password" className="block text-[13px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">
            Forgot Password?
          </Link>
          <p className="text-sm text-secondary">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary dark:text-white hover:text-gold font-medium transition-colors">
              Sign Up
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
