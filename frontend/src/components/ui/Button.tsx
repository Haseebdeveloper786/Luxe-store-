import React from 'react'
import { motion } from 'framer-motion'
import { cn } from '../../lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
}

export default function Button({
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  children,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  style,
  ...props
}: ButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center rounded-full text-[13px] font-semibold uppercase tracking-[0.14em] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:ring-offset-2'

  const variantClasses = {
    primary: 'bg-ink text-white dark:bg-white dark:text-ink hover:bg-gold hover:text-white shadow-luxe',
    secondary: 'bg-surface dark:bg-dark-surface text-primary dark:text-white hover:bg-gold hover:text-white',
    outline: 'border border-ink dark:border-white text-ink dark:text-white hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink',
    ghost: 'text-secondary hover:text-gold',
  }

  const sizeClasses = {
    sm: 'px-4 py-2 text-[11px]',
    md: 'px-7 py-3.5',
    lg: 'px-9 py-4 text-[13px]',
  }

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      whileHover={{ scale: 1.01 }}
      className={cn(baseClasses, variantClasses[variant], sizeClasses[size], 'disabled:opacity-40 disabled:cursor-not-allowed', className)}
      disabled={disabled || isLoading}
      {...(props as any)}
    >
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        children
      )}
    </motion.button>
  )
}
