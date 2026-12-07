import React from 'react'
import { cn } from '../../lib/utils'

interface CardProps {
  className?: string
  children: React.ReactNode
}

export default function Card({ className, children }: CardProps) {
  return (
    <div className={cn('bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow', className)}>
      {children}
    </div>
  )
}
