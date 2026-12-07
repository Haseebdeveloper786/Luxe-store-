import React from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'
import LoadingScreen from '../../components/LoadingScreen'
import { formatPrice } from '../../lib/utils'
import { Package, ShoppingBag, Users, TrendingUp } from 'lucide-react'

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get('/admin/stats').then(r => r.data),
  })

  const { data: recentOrders, isLoading: loadingOrders } = useQuery({
    queryKey: ['orders', { limit: 5 }],
    queryFn: () => api.get('/orders?limit=5&sort=created_at_desc').then(r => r.data),
  })

  if (isLoading) return <LoadingScreen />

  const statCards = [
    { label: 'Total Revenue', value: stats?.total_revenue ? formatPrice(stats.total_revenue) : '—', icon: TrendingUp, color: 'text-green-600 bg-green-50' },
    { label: 'Total Orders', value: stats?.total_orders ?? '—', icon: ShoppingBag, color: 'text-gold bg-gold/10' },
    { label: 'Products', value: stats?.total_products ?? '—', icon: Package, color: 'text-purple-600 bg-purple-50' },
    { label: 'Customers', value: stats?.total_customers ?? '—', icon: Users, color: 'text-orange-600 bg-orange-50' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-8">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {statCards.map(card => (
          <div key={card.label} className="bg-white border border-gray-200 rounded-2xl p-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <p className="text-2xl font-semibold">{card.value}</p>
            <p className="text-sm text-secondary mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-semibold">Recent Orders</h2>
          <a href="/admin/orders" className="text-sm text-gold hover:text-gold">View All →</a>
        </div>
        {loadingOrders ? (
          <div className="p-6 text-center text-secondary">Loading...</div>
        ) : !recentOrders?.length ? (
          <div className="p-6 text-center text-secondary">No orders yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="px-6 py-3 font-medium text-secondary">Order #</th>
                  <th className="px-6 py-3 font-medium text-secondary">Customer</th>
                  <th className="px-6 py-3 font-medium text-secondary">Total</th>
                  <th className="px-6 py-3 font-medium text-secondary">Status</th>
                  <th className="px-6 py-3 font-medium text-secondary">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono text-xs">{order.order_number}</td>
                    <td className="px-6 py-4">{`${order.shipping_first_name} ${order.shipping_last_name}`}</td>
                    <td className="px-6 py-4 font-medium">{formatPrice(order.total)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                        order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        order.status === 'shipped' ? 'bg-gold/15 text-gold' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>{order.status}</span>
                    </td>
                    <td className="px-6 py-4 text-secondary">{new Date(order.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
