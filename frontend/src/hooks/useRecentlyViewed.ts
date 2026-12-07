import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import type { Product } from '../types'

const KEY = 'luxe_recently_viewed'
const MAX = 8

function readSlugs(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as string[]) : []
  } catch {
    return []
  }
}

// Record a product as viewed (dedupe, cap at MAX, newest first)
export function recordViewed(slug: string) {
  const slugs = [slug, ...readSlugs().filter(s => s !== slug)].slice(0, MAX)
  try {
    localStorage.setItem(KEY, JSON.stringify(slugs))
  } catch {
    // ignore
  }
}

// Reactive list of recently viewed slugs (so the section can re-fetch on route change)
export function useRecentSlugs(): string[] {
  const [slugs, setSlugs] = useState<string[]>(readSlugs())

  useEffect(() => {
    const onStorage = () => setSlugs(readSlugs())
    window.addEventListener('storage', onStorage)
    const id = window.setInterval(onStorage, 1500)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearInterval(id)
    }
  }, [])

  return slugs
}

// Fetch products for the given slugs, preserving order
export function useRecentlyViewedProducts(slugs: string[]): Product[] {
  const { data } = useQuery({
    queryKey: ['recently-viewed', slugs.join(',')],
    queryFn: async () => {
      if (slugs.length === 0) return []
      const results = await Promise.allSettled(
        slugs.map(slug => api.get<Product>(`/products/${slug}`).then(r => r.data))
      )
      return results.filter((r): r is PromiseFulfilledResult<Product> => r.status === 'fulfilled')
        .map(r => r.value)
        .filter(Boolean)
    },
    enabled: slugs.length > 0,
    staleTime: 300_000,
  })
  return data || []
}
