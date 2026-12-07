import React from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import type { Order } from '../types'
import LoadingScreen from '../components/LoadingScreen'
import { formatPrice } from '../lib/utils'
import { ArrowLeft, ArrowRight, CheckCircle, Truck, Package, CreditCard, MapPin } from 'lucide-react'

const STATUS_TIMELINE = [
  { key: 'pending', label: 'Order Placed', icon: Package },
  { key: 'processing', label: 'Processing', icon: Package },
  { key: 'shipped', label: 'Shipped', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle },
]

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => api.get(`/orders/${id}`).then(r => r.data),
    enabled: !!id,
  })

  if (isLoading) return <LoadingScreen />
  if (!order) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-4xl mx-auto px-4 py-24 text-center">
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Order unavailable</p>
        <p className="text-secondary mb-8">The order you're looking for doesn't exist or has been moved.</p>
        <Link to="/account/orders" className="inline-block px-8 py-3.5 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
          View My Orders
        </Link>
      </div>
    )
  }

  const currentStepIdx = STATUS_TIMELINE.findIndex(s => s.key === order.status)

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-4xl mx-auto px-4 py-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-secondary hover:text-gold transition-colors mb-9">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Left: Timeline + Address */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Card */}
          <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7">
            <p className="text-[11px] uppercase tracking-luxe text-gold mb-2">Order</p>
            <h1 className="font-display text-2xl font-medium tracking-tight text-primary dark:text-white mb-1">#{order.order_number}</h1>
            <p className="text-sm text-secondary mb-7">{new Date(order.created_at).toLocaleString()}</p>

            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.14em] mb-7 ${
              order.status === 'delivered' ? 'bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-400' :
              order.status === 'cancelled' ? 'bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-400' :
              'bg-surface dark:bg-[#1c1c1f] text-primary dark:text-white border border-gray-200 dark:border-dark-border'
            }`}>
              {order.status === 'delivered' && <CheckCircle className="w-3.5 h-3.5" />}
              {order.status === 'cancelled' ? 'Cancelled' : order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </div>

            {/* Timeline */}
            <div className="space-y-0">
              {STATUS_TIMELINE.map((step, i) => {
                const isCompleted = i <= currentStepIdx && order.status !== 'cancelled'
                const Icon = step.icon
                return (
                  <div key={step.key} className="flex items-start gap-3.5 pb-5 last:pb-0 relative">
                    {i < STATUS_TIMELINE.length - 1 && isCompleted && (
                      <div className="absolute left-[13px] top-8 w-px h-full bg-gold/60" />
                    )}
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${isCompleted ? 'bg-gold text-ink' : 'bg-gray-100 dark:bg-[#1c1c1f] text-gray-400 dark:text-gray-500'}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${isCompleted ? 'text-primary dark:text-white' : 'text-secondary'}`}>{step.label}</p>
                      {isCompleted && i === currentStepIdx && order.status !== 'delivered' && (
                        <p className="text-[11px] uppercase tracking-[0.14em] text-gold mt-0.5">Current status</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7">
            <div className="flex items-center gap-2.5 mb-4">
              <MapPin className="w-4 h-4 text-gold" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary dark:text-white">Shipping Address</span>
            </div>
            <p className="text-sm font-medium text-primary dark:text-white">{order.shipping_first_name} {order.shipping_last_name}</p>
            <p className="text-sm text-secondary mt-1">{order.shipping_address_line1}</p>
            {order.shipping_address_line2 && <p className="text-sm text-secondary">{order.shipping_address_line2}</p>}
            <p className="text-sm text-secondary">{order.shipping_city}, {order.shipping_province} {order.shipping_postal_code}</p>
            <p className="text-sm text-secondary mt-3">{order.shipping_phone}</p>
          </div>

          {/* Payment */}
          <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7">
            <div className="flex items-center gap-2.5 mb-4">
              <CreditCard className="w-4 h-4 text-gold" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary dark:text-white">Payment</span>
            </div>
            <p className="text-sm capitalize text-secondary">{order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method}</p>
          </div>
        </div>

        {/* Right: Order Items */}
        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-7">
            <h2 className="font-display text-2xl font-medium tracking-tight text-primary dark:text-white mb-6">Order Items</h2>
            <div className="space-y-5">
              {order.items?.map((item: any, i: number) => (
                <div key={i} className="flex gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 dark:bg-[#1c1c1f] flex-shrink-0">
                    {item.product_image
                      ? <img src={item.product_image} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center bg-surface dark:bg-[#1c1c1f]"><Package className="w-5 h-5 text-gold" /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-primary dark:text-white truncate">
                      {item.product_slug
                        ? <Link to={`/product/${item.product_slug}`} className="hover:text-gold transition-colors">{item.product_name}</Link>
                        : item.product_name}
                    </p>
                    <p className="text-xs text-secondary mt-1 uppercase tracking-wider">
                      {[item.color, item.size].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-xs text-secondary mt-0.5">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-medium text-sm text-primary dark:text-white">{formatPrice(item.total_price)}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 dark:border-dark-border mt-7 pt-5 space-y-2.5">
              <div className="flex justify-between text-sm text-secondary"><span>Subtotal</span><span className="text-primary dark:text-white">{formatPrice(order.subtotal)}</span></div>
              <div className="flex justify-between text-sm text-secondary"><span>Shipping</span><span className="text-primary dark:text-white">{formatPrice(order.shipping_fee)}</span></div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-sm text-gold"><span>Discount</span><span>-{formatPrice(order.discount_amount)}</span></div>
              )}
              <div className="flex justify-between font-semibold border-t border-gray-200 dark:border-dark-border pt-4 text-base"><span className="text-primary dark:text-white">Total</span><span className="text-primary dark:text-white">{formatPrice(order.total)}</span></div>
            </div>
          </div>

          {order.status === 'delivered' && order.items?.length > 0 && (
            <Link
              to={`/product/${order.items[0].product_slug}`}
              className="mt-5 flex w-full items-center justify-center gap-2 py-3.5 px-4 border border-ink dark:border-white text-ink dark:text-white rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300"
            >
              Leave a Review
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
