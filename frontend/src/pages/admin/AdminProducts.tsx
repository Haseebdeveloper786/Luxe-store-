import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import type { Product } from '../../types'
import { formatPrice } from '../../lib/utils'
import LoadingScreen from '../../components/LoadingScreen'
import { Plus, Edit2, Trash2, Search } from 'lucide-react'
import Input from '../../components/ui/Input'

export default function AdminProducts() {
  const queryClient = useQueryClient()
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [formData, setFormData] = useState<any>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => api.get('/admin/products?limit=100').then(r => r.data),
  })

  const createOrUpdate = useMutation({
    mutationFn: async (data: any) => {
      if (editingProduct) {
        return api.put(`/admin/products/${editingProduct.id}`, data)
      }
      return api.post('/admin/products', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      setShowForm(false)
      setEditingProduct(null)
      setFormData({})
      setErrors({})
    },
  })

  const deleteProduct = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/products/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  })

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setFormData({
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      category_id: product.category_id,
      fabric: product.fabric || '',
      care_instructions: product.care_instructions || '',
      is_featured: product.is_featured,
      is_new_arrival: product.is_new_arrival,
      is_bestseller: product.is_bestseller,
      is_on_sale: product.is_on_sale,
    })
    setShowForm(true)
  }

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev: Record<string, any>) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors(prev => { const n = { ...prev }; delete n[field]; return n })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}
    if (!formData.name?.trim()) newErrors.name = 'Name required'
    if (!formData.slug?.trim()) newErrors.slug = 'Slug required'
    if (!formData.category_id) newErrors.category_id = 'Category required'
    if (Object.keys(newErrors).length) { setErrors(newErrors); return }

    createOrUpdate.mutate(formData)
  }

  const filtered = data?.data?.filter((p: Product) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.slug.toLowerCase().includes(search.toLowerCase())
  ) || []

  if (isLoading) return <LoadingScreen />

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold">Products</h1>
        <button onClick={() => { setEditingProduct(null); setFormData({}); setShowForm(true) }} className="bg-ink text-white px-4 py-2.5 rounded-full text-sm font-medium hover:bg-gold flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-6 mb-8 space-y-4">
          <h2 className="font-semibold text-lg">{editingProduct ? 'Edit Product' : 'New Product'}</h2>
          <Input label="Product Name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} error={errors.name} placeholder="Premium Cotton T-Shirt" />
          <Input label="Slug" value={formData.slug} onChange={(e) => handleChange('slug', e.target.value)} error={errors.slug} placeholder="premium-cotton-t-shirt" />
          <label className="block">
            <span className="text-sm font-medium">Category ID (UUID)</span>
            <input type="text" value={formData.category_id || ''} onChange={e => handleChange('category_id', e.target.value)} className="mt-1 w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40" placeholder="uuid-here" />
            {errors.category_id && <p className="text-red-500 text-xs mt-1">{errors.category_id}</p>}
          </label>
          <textarea value={formData.description || ''} onChange={e => handleChange('description', e.target.value)} placeholder="Product description..." className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/40 resize-none h-24" />
          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center gap-2"><input type="checkbox" checked={formData.is_featured} onChange={e => handleChange('is_featured', e.target.checked)} className="accent-gold" /><span className="text-sm">Featured</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={formData.is_new_arrival} onChange={e => handleChange('is_new_arrival', e.target.checked)} className="accent-gold" /><span className="text-sm">New Arrival</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={formData.is_bestseller} onChange={e => handleChange('is_bestseller', e.target.checked)} className="accent-gold" /><span className="text-sm">Best Seller</span></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={formData.is_on_sale} onChange={e => handleChange('is_on_sale', e.target.checked)} className="accent-gold" /><span className="text-sm">On Sale</span></label>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={createOrUpdate.isPending} className="bg-ink text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gold disabled:opacity-50">
              {createOrUpdate.isPending ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="border border-gray-300 px-6 py-2.5 rounded-full text-sm hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-4">
          <Search className="w-4 h-4 text-secondary" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." className="flex-1 text-sm outline-none" />
          <span className="text-sm text-secondary">{filtered.length} of {data?.data?.length || 0}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr>
                <th className="px-6 py-3 font-medium text-secondary">Product</th>
                <th className="px-6 py-3 font-medium text-secondary">Category</th>
                <th className="px-6 py-3 font-medium text-secondary">Price</th>
                <th className="px-6 py-3 font-medium text-secondary">Stock</th>
                <th className="px-6 py-3 font-medium text-secondary">Status</th>
                <th className="px-6 py-3 font-medium text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((product: Product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                        <img src={product.images?.find(i => i.is_primary)?.url || product.images?.[0]?.url || ''} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-secondary">{product.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-secondary">{product.category?.name || '—'}</td>
                  <td className="px-6 py-4 font-medium">{product.variants[0] ? formatPrice(product.variants[0].price) : '—'}</td>
                  <td className="px-6 py-4">{product.variants?.reduce((s, v) => s + v.inventory_quantity, 0) || 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${product.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {product.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => handleEdit(product)} className="p-1.5 hover:bg-gray-100 rounded-lg mr-1"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => deleteProduct.mutate(product.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
