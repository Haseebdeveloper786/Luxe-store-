import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import type { HeroBanner } from '../../types'
import LoadingScreen from '../../components/LoadingScreen'
import { Plus, Trash2, Edit2, ChevronUp, ChevronDown } from 'lucide-react'

export default function AdminHomepage() {
  const queryClient = useQueryClient()
  const [editingBanner, setEditingBanner] = useState<HeroBanner | null>(null)
  const [formData, setFormData] = useState({ title: '', subtitle: '', image_url: '', cta_link: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: () => api.get('/admin/banners').then(r => r.data),
  })

  const sortBanners = async (fromId: string, direction: 'up' | 'down') => {
    const sorted = [...(data || [])]
    const idx = sorted.findIndex(b => b.id === fromId)
    if ((direction === 'up' && idx === 0) || (direction === 'down' && idx === sorted.length - 1)) return
    ;[sorted[idx], sorted[idx + (direction === 'up' ? -1 : 1)]] = [sorted[idx + (direction === 'up' ? -1 : 1)], sorted[idx]]
    for (let i = 0; i < sorted.length; i++) {
      await api.put(`/admin/banners/${sorted[i].id}`, { sort_order: i + 1 })
    }
    queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
  }

  const updateBanner = useMutation({
    mutationFn: async (data: any) => {
      if (editingBanner) return api.put(`/admin/banners/${editingBanner.id}`, data)
      return api.post('/admin/banners', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
      setEditingBanner(null)
    },
  })

  const deleteBanner = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/banners/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  })

  const toggleActive = async (banner: HeroBanner) => {
    await api.put(`/admin/banners/${banner.id}`, { is_active: !banner.is_active })
    queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold">Homepage Banners</h1>
        <button onClick={() => { setEditingBanner(null); setFormData({ title: '', subtitle: '', image_url: '', cta_link: '' }); }} className="bg-ink text-white px-4 py-2.5 rounded-full text-sm font-medium hover:bg-gold flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Banner
        </button>
      </div>

      {/* Edit Form */}
      {editingBanner && (
        <form onSubmit={e => { e.preventDefault(); updateBanner.mutate({ ...formData, is_active: editingBanner.is_active }) }} className="bg-white border border-gray-200 rounded-2xl p-6 mb-6 space-y-4">
          <h2 className="font-semibold">{editingBanner.id ? 'Edit Banner' : 'New Banner'}</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Subtitle</label>
              <input value={formData.subtitle} onChange={e => setFormData(p => ({ ...p, subtitle: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Image URL</label>
              <input value={formData.image_url} onChange={e => setFormData(p => ({ ...p, image_url: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">CTA Link (optional)</label>
              <input value={formData.cta_link} onChange={e => setFormData(p => ({ ...p, cta_link: e.target.value }))} placeholder="/shop" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" />
            </div>
          </div>
          {formData.image_url && (
            <img src={formData.image_url} alt="" className="w-full h-48 object-cover rounded-lg" />
          )}
          <div className="flex gap-3">
            <button type="submit" disabled={updateBanner.isPending} className="bg-ink text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gold disabled:opacity-50">
              Save
            </button>
            <button type="button" onClick={() => setEditingBanner(null)} className="border border-gray-300 px-6 py-2.5 rounded-full text-sm hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      {/* Banners List */}
      <div className="space-y-4">
        {(data || []).map((banner: HeroBanner, idx: number) => (
          <div key={banner.id} className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-4">
            <div className="flex flex-col gap-1">
              <button onClick={() => sortBanners(banner.id, 'up')} className="p-1 hover:bg-gray-100 rounded" disabled={idx === 0}><ChevronUp className="w-4 h-4" /></button>
              <button onClick={() => sortBanners(banner.id, 'down')} className="p-1 hover:bg-gray-100 rounded" disabled={idx === data!.length - 1}><ChevronDown className="w-4 h-4" /></button>
            </div>
            <div className="w-32 h-20 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
              <img src={banner.image_url} alt="" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{banner.title}</p>
              <p className="text-sm text-secondary truncate">{banner.subtitle}</p>
              <p className="text-xs text-secondary mt-1">{banner.cta_link || 'No link'}</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-secondary">Active</span>
                <input type="checkbox" checked={banner.is_active} onChange={() => toggleActive(banner)} className="accent-gold w-4 h-4" />
              </label>
            </div>
            <button onClick={() => { setEditingBanner(banner); setFormData({ title: banner.title, subtitle: banner.subtitle || '', image_url: banner.image_url, cta_link: banner.cta_link || '' }) }} className="p-2 hover:bg-gray-100 rounded-lg"><Edit2 className="w-4 h-4" /></button>
            <button onClick={() => deleteBanner.mutate(banner.id)} className="p-2 hover:bg-red-50 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {(data || []).length === 0 && (
          <div className="text-center py-12 text-secondary bg-white border border-gray-200 rounded-2xl">No banners yet</div>
        )}
      </div>
    </div>
  )
}
