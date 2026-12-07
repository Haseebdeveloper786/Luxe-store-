import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import LoadingScreen from '../../components/LoadingScreen'
import { formatPrice } from '../../lib/utils'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'

const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

export default function AdminOrders() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState<any>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'orders', page, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '20', page: String(page) })
      if (statusFilter) params.set('status', statusFilter)
      return api.get(`/admin/orders?${params}`).then(r => r.data)
    },
  })

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/admin/orders/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      setSelectedOrder(null)
    },
  })

  const filteredOrders = data?.data?.filter((o: any) =>
    !search || o.order_number.includes(search.toUpperCase())
  ) || []

  if (isLoading) return <LoadingScreen />

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-8">Orders</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by order number..."
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm"
        >
          <option value="">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr>
                <th className="px-6 py-3 font-medium text-secondary">Order #</th>
                <th className="px-6 py-3 font-medium text-secondary">Customer</th>
                <th className="px-6 py-3 font-medium text-secondary">Items</th>
                <th className="px-6 py-3 font-medium text-secondary">Total</th>
                <th className="px-6 py-3 font-medium text-secondary">Payment</th>
                <th className="px-6 py-3 font-medium text-secondary">Status</th>
                <th className="px-6 py-3 font-medium text-secondary">Date</th>
                <th className="px-6 py-3 font-medium text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredOrders.map((order: any) => (
                <tr key={order.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedOrder(order)}>
                  <td className="px-6 py-4 font-mono">{order.order_number}</td>
                  <td className="px-6 py-4">{`${order.shipping_first_name} ${order.shipping_last_name}`}</td>
                  <td className="px-6 py-4">{order.items?.length || 0}</td>
                  <td className="px-6 py-4 font-medium">{formatPrice(order.total)}</td>
                  <td className="px-6 py-4 capitalize text-secondary">{order.payment_method}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                      order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      order.status === 'shipped' ? 'bg-gold/15 text-gold' :
                      order.status === 'processing' ? 'bg-purple-100 text-purple-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>{order.status}</span>
                  </td>
                  <td className="px-6 py-4 text-secondary">{new Date(order.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedOrder(order) }} className="text-gold hover:text-gold text-sm">View</button>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr><td colSpan={8} className="px-6 py-12 text-center text-secondary">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {data?.total_pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-2 border border-gray-300 rounded-lg disabled:opacity-40">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-secondary">{page} of {data.total_pages}</span>
          <button disabled={page >= data.total_pages} onClick={() => setPage(p => p + 1)} className="p-2 border border-gray-300 rounded-lg disabled:opacity-40">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold">Order #{selectedOrder.order_number}</h2>
                  <p className="text-sm text-secondary mt-1">{new Date(selectedOrder.created_at).toLocaleString()}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  selectedOrder.status === 'delivered' ? 'bg-green-100 text-green-700' :
                  selectedOrder.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                  'bg-yellow-100 text-yellow-700'
                }`}>{selectedOrder.status}</span>
              </div>

              <div className="space-y-3 mb-6">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-secondary mb-1">Shipping Address</p>
                    <p>{selectedOrder.shipping_address_line1}</p>
                    <p>{selectedOrder.shipping_city}, {selectedOrder.shipping_province} {selectedOrder.shipping_postal_code}</p>
                  </div>
                  <div>
                    <p className="text-secondary mb-1">Contact</p>
                    <p>{selectedOrder.email}</p>
                    <p>{selectedOrder.phone}</p>
                  </div>
                </div>
              </div>

              {/* Items */}
              <h3 className="font-medium mb-3">Items</h3>
              <div className="space-y-2 mb-6">
                {selectedOrder.items?.map((item: any, i: number) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-secondary">{item.product_variant?.product?.name} × {item.quantity}</span>
                    <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-secondary"><span>Subtotal</span><span>{formatPrice(selectedOrder.subtotal)}</span></div>
                <div className="flex justify-between text-secondary"><span>Shipping</span><span>{formatPrice(selectedOrder.shipping_fee)}</span></div>
                {selectedOrder.discount_amount > 0 && (
                  <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatPrice(selectedOrder.discount_amount)}</span></div>
                )}
                <div className="flex justify-between font-semibold border-t pt-2"><span>Total</span><span>{formatPrice(selectedOrder.total)}</span></div>
              </div>

              {/* Status Update */}
              <div className="mt-6 pt-6 border-t">
                <label className="block text-sm font-medium mb-2">Update Status</label>
                <select
                  value={selectedOrder.status}
                  onChange={e => updateStatus.mutate({ id: selectedOrder.id, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40"
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>

              <button onClick={() => setSelectedOrder(null)} className="mt-4 w-full border border-gray-300 py-3 rounded-full text-sm hover:bg-gray-50">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
