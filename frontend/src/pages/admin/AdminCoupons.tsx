import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import LoadingScreen from '../../components/LoadingScreen'
import { Plus, Trash2 } from 'lucide-react'

export default function AdminCoupons() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ code: '', discount_percentage: '', min_purchase: '', expires_at: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => api.get('/admin/coupons').then(r => r.data),
  })

  const createCoupon = useMutation({
    mutationFn: (data: any) => api.post('/admin/coupons', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] })
      setShowForm(false)
      setFormData({ code: '', discount_percentage: '', min_purchase: '', expires_at: '' })
    },
  })

  const deleteCoupon = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/coupons/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createCoupon.mutate({
      ...formData,
      discount_percentage: parseInt(formData.discount_percentage),
      min_purchase: formData.min_purchase ? parseFloat(formData.min_purchase) : undefined,
      expires_at: formData.expires_at || null,
    })
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold">Coupons</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-ink text-white px-4 py-2.5 rounded-full text-sm font-medium hover:bg-gold flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Coupon
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 space-y-4">
          <h2 className="font-semibold">New Coupon</h2>
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Code</label>
              <input value={formData.code} onChange={e => setFormData(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40 uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Discount %</label>
              <input type="number" value={formData.discount_percentage} onChange={e => setFormData(p => ({ ...p, discount_percentage: e.target.value }))} placeholder="20" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Min Purchase (PKR)</label>
              <input type="number" value={formData.min_purchase} onChange={e => setFormData(p => ({ ...p, min_purchase: e.target.value }))} placeholder="0" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Expires</label>
              <input type="date" value={formData.expires_at} onChange={e => setFormData(p => ({ ...p, expires_at: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
          </div>
          <button type="submit" disabled={createCoupon.isPending} className="bg-ink text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gold disabled:opacity-50">
            Create Coupon
          </button>
        </form>
      )}

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr>
                <th className="px-6 py-3 font-medium text-secondary">Code</th>
                <th className="px-6 py-3 font-medium text-secondary">Discount</th>
                <th className="px-6 py-3 font-medium text-secondary">Min Purchase</th>
                <th className="px-6 py-3 font-medium text-secondary">Expires</th>
                <th className="px-6 py-3 font-medium text-secondary">Uses</th>
                <th className="px-6 py-3 font-medium text-secondary">Status</th>
                <th className="px-6 py-3 font-medium text-secondary"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((coupon: any) => (
                <tr key={coupon.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-mono font-medium">{coupon.code}</td>
                  <td className="px-6 py-4">{coupon.discount_percentage}%</td>
                  <td className="px-6 py-4">{coupon.min_purchase ? `PKR ${coupon.min_purchase.toLocaleString()}` : 'None'}</td>
                  <td className="px-6 py-4 text-secondary">{coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString() : 'Never'}</td>
                  <td className="px-6 py-4">{coupon.usage_count ?? 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${coupon.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {coupon.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => deleteCoupon.mutate(coupon.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
              {(data || []).length === 0 && (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-secondary">No coupons yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
