import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import type { WishlistItem } from '../types'

// Counts items in the logged-in user's wishlist. Returns 0 when not signed in.
export function useWishlist() {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null

  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.get<WishlistItem[]>('/wishlist').then(r => r.data),
    enabled: !!token,
    staleTime: 60_000,
  })

  return {
    items: data || [],
    count: data?.length || 0,
    isLoading,
    isAuthenticated: !!token,
  }
}
