import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import LoadingScreen from '../components/LoadingScreen'
import { formatPrice } from '../lib/utils'
import { User, Package, Heart, MapPin, LogOut, Settings, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

type Tab = 'profile' | 'orders' | 'wishlist' | 'addresses' | 'settings'

interface Order {
  id: string
  order_number: string
  created_at: string
  total: number
  status: string
  payment_method: string
  items: Array<{ product_variant: { product?: { name: string; images?: Array<{ url: string }> } } }>
}

interface WishlistItem {
  id: string
  product_variant_id: string
  product: {
    id: string
    name: string
    slug: string
    price: number
    color: string
    size: string
    images?: Array<{ url: string; is_primary?: boolean }>
  }
}

export default function Account() {
  const [activeTab, setActiveTab] = useState<Tab>('profile')

  const { data: profile, isLoading: loadingProfile } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get('/auth/me').then(r => r.data),
    enabled: !!localStorage.getItem('token'),
  })

  const { data: orders, isLoading: loadingOrders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.get('/orders').then(r => r.data),
    enabled: activeTab === 'orders' && !!localStorage.getItem('token'),
  })

  const { data: wishlist, isLoading: loadingWishlist, refetch: refetchWishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => api.get<WishlistItem[]>('/wishlist').then(r => r.data),
    enabled: activeTab === 'wishlist' && !!localStorage.getItem('token'),
  })

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  if (!localStorage.getItem('token')) {
    window.location.href = '/login'
    return null
  }

  const handleRemoveFromWishlist = async (itemId: string) => {
    await api.delete(`/wishlist/${itemId}`)
    toast.success('Removed from wishlist')
    refetchWishlist()
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-10">
      <p className="text-[11px] uppercase tracking-luxe text-gold mb-2">Your account</p>
      <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-primary dark:text-white mb-9">Client Account</h1>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-surface dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-6 sticky top-24">
            {profile && (
              <div className="text-center mb-7">
                <div className="w-16 h-16 bg-white dark:bg-[#1c1c1f] ring-1 ring-gold/40 rounded-full flex items-center justify-center mx-auto mb-3 shadow-luxe">
                  <span className="font-display text-2xl font-medium text-ink dark:text-white">
                    {profile.first_name?.[0]}{profile.last_name?.[0]}
                  </span>
                </div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-primary dark:text-white">{profile.first_name} {profile.last_name}</p>
                <p className="text-xs text-secondary mt-1">{profile.email}</p>
              </div>
            )}

            <nav className="space-y-1.5">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-[13px] font-medium transition-all duration-300 ${
                    activeTab === tab.id
                      ? 'bg-white dark:bg-[#1c1c1f] shadow-luxe text-ink dark:text-white'
                      : 'text-secondary hover:text-gold'
                  }`}
                >
                  <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-gold' : ''}`} />
                  {tab.label}
                </button>
              ))}
              <button
                onClick={() => { localStorage.removeItem('token'); window.location.href = '/' }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left text-[13px] font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors mt-4"
              >
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </nav>
          </div>
        </div>

        {/* Content */}
        <div className="lg:col-span-3">
          {loadingProfile && !['orders', 'wishlist'].includes(activeTab) ? (
            <LoadingScreen message="Loading..." />
          ) : activeTab === 'profile' && profile ? (
            <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7 md:p-8">
              <h2 className="font-display text-3xl font-medium tracking-tight text-primary dark:text-white mb-7">My Profile</h2>
              <div className="grid md:grid-cols-2 gap-7">
                <div><p className="text-[11px] uppercase tracking-[0.18em] text-secondary mb-1.5">First Name</p><p className="font-medium text-primary dark:text-white">{profile.first_name}</p></div>
                <div><p className="text-[11px] uppercase tracking-[0.18em] text-secondary mb-1.5">Last Name</p><p className="font-medium text-primary dark:text-white">{profile.last_name}</p></div>
                <div><p className="text-[11px] uppercase tracking-[0.18em] text-secondary mb-1.5">Email</p><p className="font-medium text-primary dark:text-white">{profile.email}</p></div>
                <div><p className="text-[11px] uppercase tracking-[0.18em] text-secondary mb-1.5">Phone</p><p className="font-medium text-primary dark:text-white">{profile.phone || 'Not set'}</p></div>
              </div>
            </div>
          ) : activeTab === 'orders' ? (
            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-primary dark:text-white mb-7">My Orders</h2>
              {loadingOrders ? <LoadingScreen /> : !orders?.length ? (
                <div className="text-center py-16 bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl text-secondary text-sm">No orders yet</div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order: any) => (
                    <div key={order.id} className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
                        <div>
                          <p className="font-medium text-primary dark:text-white">Order #{order.order_number}</p>
                          <p className="text-sm text-secondary mt-0.5">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                        <span className={`px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.12em] ${
                          order.status === 'delivered' ? 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-400' :
                          order.status === 'cancelled' ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-400' :
                          'bg-surface dark:bg-[#1c1c1f] text-gold border border-gold/30'
                        }`}>{order.status}</span>
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-dark-border">
                        <span className="font-semibold text-primary dark:text-white">{formatPrice(order.total)}</span>
                        <Link to={`/order/${order.order_number}`} className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">View Details</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'wishlist' ? (
            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-primary dark:text-white mb-7">My Wishlist</h2>
              {loadingWishlist ? <LoadingScreen /> : !wishlist?.length ? (
                <div className="text-center py-16 text-secondary bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl">
                  <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                  <p className="text-sm">Your wishlist is empty</p>
                  <Link to="/shop" className="inline-block mt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">Browse Products</Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                  {wishlist.map((item: WishlistItem) => (
                    <div key={item.id} className="group relative">
                      <Link to={`/product/${item.product.slug}`} className="block">
                        <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 dark:bg-[#1c1c1f] mb-3">
                          <img
                            src={item.product.images?.find(i => i.is_primary)?.url || item.product.images?.[0]?.url || ''}
                            alt={item.product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <p className="text-sm font-medium text-primary dark:text-white line-clamp-1">{item.product.name}</p>
                        <p className="text-xs text-secondary uppercase tracking-wider mt-0.5">{item.product.color} / {item.product.size}</p>
                        <p className="text-sm font-semibold text-gold mt-1">{formatPrice(item.product.price)}</p>
                      </Link>
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemoveFromWishlist(item.id) }}
                        className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/90 dark:bg-ink/80 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 dark:hover:bg-red-950/40"
                        title="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4 text-gray-600 dark:text-gray-300 hover:text-red-500" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'addresses' ? (
            <div>
              <h2 className="font-display text-3xl font-medium tracking-tight text-primary dark:text-white mb-7">My Addresses</h2>
              <div className="text-center py-16 text-secondary bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl">
                <MapPin className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p className="text-sm">No saved addresses yet</p>
                <button className="mt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-gold hover:text-primary dark:hover:text-white transition-colors link-luxe">Add Address</button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7 md:p-8">
              <h2 className="font-display text-3xl font-medium tracking-tight text-primary dark:text-white mb-7">Settings</h2>
              <div className="space-y-6">
                <p className="text-[11px] uppercase tracking-[0.18em] text-secondary">Notification preferences</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-primary dark:text-white">Email notifications for orders</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-[#1c1c1f] rounded-full peer-checked:bg-gold after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                  </label>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-primary dark:text-white">Promotional emails</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 dark:bg-[#1c1c1f] rounded-full peer-checked:bg-gold after:content-[''] after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
