import React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../../lib/api'
import LoadingScreen from '../../components/LoadingScreen'
import { Save } from 'lucide-react'

export default function AdminSettings() {
  const queryClient = useQueryClient()
  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => api.get('/admin/settings').then(r => r.data),
  })

  const updateSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string | number | boolean }) =>
      api.put('/admin/settings', { key, value }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] }),
  })

  if (isLoading) return <LoadingScreen />

  const settingRows = [
    { key: 'store_name', label: 'Store Name', type: 'text', defaultValue: 'LUXE' },
    { key: 'currency', label: 'Currency', type: 'text', defaultValue: 'PKR' },
    { key: 'free_shipping_threshold', label: 'Free Shipping Threshold (PKR)', type: 'number', defaultValue: '5000' },
    { key: 'standard_shipping_cost', label: 'Standard Shipping Cost (PKR)', type: 'number', defaultValue: '250' },
    { key: 'contact_email', label: 'Contact Email', type: 'email', defaultValue: 'support@luxe.pk' },
    { key: 'contact_phone', label: 'Contact Phone', type: 'text', defaultValue: '+92 300 1234567' },
    { key: 'tax_percentage', label: 'Tax Percentage (%)', type: 'number', defaultValue: '0' },
    { key: 'logo_url', label: 'Logo URL', type: 'text' },
    { key: 'footer_text', label: 'Footer Text', type: 'text' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-8">Store Settings</h1>

      <form onSubmit={(e) => { e.preventDefault(); settings.forEach((s: any) => { if (s.value !== undefined) updateSetting.mutate({ key: s.key, value: s.value }) }) }} className="space-y-4 max-w-2xl">
        {settingRows.map(({ key, label, type, defaultValue }) => (
          <div key={key} className="bg-white border border-gray-200 rounded-2xl p-5">
            <label className="block text-sm font-medium mb-1.5">{label}</label>
            <input
              type={type}
              defaultValue={settings?.find((s: any) => s.key === key)?.value ?? defaultValue ?? ''}
              name={key}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>
        ))}
        <button type="submit" disabled={updateSetting.isPending} className="bg-ink text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-gold disabled:opacity-50 flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </form>

      <div className="mt-12 bg-surface border border-gray-200 rounded-2xl p-6 max-w-2xl">
        <h2 className="font-semibold mb-3">Super Admin Credentials</h2>
        <p className="text-sm text-secondary">Create your admin account by visiting <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">POST /api/auth/register</code> with email set to your desired admin email.</p>
        <p className="text-sm text-secondary mt-2">Set the role field to <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">admin</code>.</p>
      </div>
    </div>
  )
}
