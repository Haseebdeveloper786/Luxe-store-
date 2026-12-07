import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'
import LoadingScreen from '../../components/LoadingScreen'
import { Search } from 'lucide-react'

export default function AdminCustomers() {
  const [search, setSearch] = useState('')
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'customers'],
    queryFn: () => api.get('/admin/customers').then(r => r.data),
  })

  const filtered = data?.data?.filter((c: any) =>
    c.first_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.last_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  ) || []

  if (isLoading) return <LoadingScreen />

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-8">Customers</h1>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search customers..."
          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gold/40"
        />
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left">
              <tr>
                <th className="px-6 py-3 font-medium text-secondary">Name</th>
                <th className="px-6 py-3 font-medium text-secondary">Email</th>
                <th className="px-6 py-3 font-medium text-secondary">Phone</th>
                <th className="px-6 py-3 font-medium text-secondary">Orders</th>
                <th className="px-6 py-3 font-medium text-secondary">Spent</th>
                <th className="px-6 py-3 font-medium text-secondary">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((customer: any) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium">{customer.first_name} {customer.last_name}</td>
                  <td className="px-6 py-4 text-secondary">{customer.email}</td>
                  <td className="px-6 py-4">{customer.phone || '—'}</td>
                  <td className="px-6 py-4">{customer.orders_count ?? 0}</td>
                  <td className="px-6 py-4">{customer.total_spent ? `PKR ${customer.total_spent.toLocaleString()}` : '—'}</td>
                  <td className="px-6 py-4 text-secondary">{new Date(customer.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-secondary">No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
