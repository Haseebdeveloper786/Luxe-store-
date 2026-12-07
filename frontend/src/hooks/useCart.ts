import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { Cart, CartItem } from '../types'

export function useCart() {
  const queryClient = useQueryClient()

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.get<Cart>('/cart').then(res => res.data),
  })

  const addItemMutation = useMutation({
    mutationFn: ({ productVariantId, quantity }: { productVariantId: string, quantity: number }) =>
      api.post<CartItem>('/cart/items', { product_variant_id: productVariantId, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  const updateItemMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string, quantity: number }) =>
      api.put<CartItem>(`/cart/items/${itemId}`, { quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  const removeItemMutation = useMutation({
    mutationFn: (itemId: string) => api.delete(`/cart/items/${itemId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  const clearCartMutation = useMutation({
    mutationFn: () => api.delete('/cart'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  const addItem = (productVariantId: string, quantity = 1) => addItemMutation.mutate({ productVariantId, quantity })
  const updateItem = (itemId: string, quantity: number) => updateItemMutation.mutate({ itemId, quantity })
  const removeItem = (itemId: string) => removeItemMutation.mutate(itemId)
  const clearCart = () => clearCartMutation.mutate()

  const totalItems = cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0
  const subtotal = cart?.items.reduce((sum, item) => {
    const price = item.price ?? item.product_variant?.price ?? 0
    return sum + price * item.quantity
  }, 0) || 0

  return {
    cart,
    isLoading,
    totalItems,
    subtotal,
    addItem,
    updateItem,
    removeItem,
    clearCart,
    isAdding: addItemMutation.isPending,
    isUpdating: updateItemMutation.isPending,
    isRemoving: removeItemMutation.isPending,
    isClearing: clearCartMutation.isPending,
  }
}
