import React, { createContext, useContext, useState, useEffect } from 'react'

type Currency = 'PKR' | 'USD'

interface CurrencyContextType {
  currency: Currency
  setCurrency: (currency: Currency) => void
  formatPrice: (price: number) => string
  exchangeRate: number // 1 USD = X PKR
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined)

// Exchange rate: 1 USD = 278 PKR (approximate)
const EXCHANGE_RATE = 278

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('currency') as Currency) || 'PKR'
    }
    return 'PKR'
  })

  useEffect(() => {
    localStorage.setItem('currency', currency)
  }, [currency])

  const formatPrice = (price: number): string => {
    if (currency === 'USD') {
      const usdPrice = price / EXCHANGE_RATE
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(usdPrice)
    }
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price)
  }

  const setCurrency = (c: Currency) => setCurrencyState(c)

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice, exchangeRate: EXCHANGE_RATE }}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider')
  return context
}