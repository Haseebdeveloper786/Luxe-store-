import React, { forwardRef } from 'react'
import { cn } from '../../lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  icon?: React.ReactNode
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    label,
    error,
    icon,
    ...props
  },
  ref
) {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-[11px] uppercase tracking-[0.18em] text-secondary">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={cn(
            'w-full px-4 py-3.5 border border-gray-300 dark:border-dark-border bg-white dark:bg-[#151517] rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent transition-shadow',
            icon && 'pl-11',
            error && 'border-red-500 focus:ring-red-500/50',
            className
          )}
          {...props}
        />
      </div>
      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  )
})

export default Input
