import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import api from '../lib/api'
import { useCart } from '../hooks/useCart'
import { formatPrice, cn } from '../lib/utils'
import Input from '../components/ui/Input'
import { CheckCircle, Lock, ShieldCheck, Check } from 'lucide-react'

const checkoutSchema = z.object({
  email: z.string().email('Invalid email'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  first_name: z.string().min(2, 'First name required'),
  last_name: z.string().min(2, 'Last name required'),
  address_line1: z.string().min(5, 'Address required'),
  address_line2: z.string().optional(),
  city: z.string().min(2, 'City required'),
  province: z.string().min(2, 'Province required'),
  postal_code: z.string().min(5, 'Postal code required'),
  country: z.string().default('Pakistan'),
  payment_method: z.enum(['cod', 'online']).default('cod'),
  order_notes: z.string().optional(),
  same_billing: z.boolean().default(true),
  billing_address_line1: z.string().optional(),
  billing_city: z.string().optional(),
  billing_province: z.string().optional(),
  billing_postal_code: z.string().optional(),
}).refine(data => {
  if (!data.same_billing) {
    return data.billing_address_line1 && data.billing_city && data.billing_province && data.billing_postal_code
  }
  return true
}, { message: 'Billing address required', path: ['billing_address_line1'] })

type FormData = z.infer<typeof checkoutSchema>

const PROVINCES = ['Punjab', 'Sindh', 'KPK', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Kashmir']

export default function Checkout() {
  const navigate = useNavigate()
  const { cart, totalItems, subtotal, clearCart } = useCart()
  const [step, setStep] = useState(1)
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null)
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [couponError, setCouponError] = useState('')

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { country: 'Pakistan', same_billing: true, payment_method: 'cod' },
  })

  const sameBilling = watch('same_billing')
  const shippingFee = subtotal >= 5000 ? 0 : 250
  const discountAmount = appliedCoupon ? subtotal * 0.1 : 0 // simplified — backend calculates real value
  const taxAmount = Math.round((subtotal - discountAmount) * 0.0) // No tax by default
  const total = subtotal + shippingFee - discountAmount + taxAmount

  const placeOrderMutation = useMutation({
    mutationFn: (data: FormData) =>
      api.post('/orders', {
        ...data,
        coupon_code: appliedCoupon || undefined,
        subtotal,
        shipping_fee: shippingFee,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total,
      }).then(r => r.data),
    onSuccess: (res) => {
      setPlacedOrderId(res.order_number)
      setOrderPlaced(true)
      clearCart()
      navigate(`/order/${res.order_number}`)
    },
  })

  const applyCouponMutation = useMutation({
    mutationFn: (code: string) => api.post('/coupons/validate', { code }),
    onSuccess: (res, code) => {
      if (res.data.is_valid && res.data.order_total >= (res.data.min_purchase || 0)) {
        setAppliedCoupon(code)
        setCouponError('')
      } else {
        setCouponError('Invalid or expired coupon')
      }
    },
    onError: () => setCouponError('Invalid coupon code'),
  })

  const onSubmit = async (data: FormData) => {
    setStep(2)
    await placeOrderMutation.mutateAsync(data)
  }

  if (!cart?.items.length && !orderPlaced) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-24 text-center">
        <p className="text-[11px] uppercase tracking-luxe text-gold mb-4">Checkout</p>
        <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance text-primary dark:text-white mb-3">Your bag is empty</h1>
        <p className="text-secondary mb-8">Discover pieces worth keeping.</p>
        <Link
          to="/shop"
          className="inline-block px-9 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  if (orderPlaced && placedOrderId) {
    return (
      <div className="bg-white dark:bg-[#0a0a0b] max-w-2xl mx-auto px-4 py-20 text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}>
          <div className="w-24 h-24 mx-auto rounded-full bg-surface dark:bg-[#151517] flex items-center justify-center mb-7 shadow-luxe">
            <Check className="w-10 h-10 text-gold" />
          </div>
          <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Order confirmed</p>
          <h1 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance text-primary dark:text-white mb-3">Thank You for Your Order</h1>
          <p className="text-secondary mb-2 text-[11px] uppercase tracking-[0.2em]">Order Number</p>
          <p className="text-2xl font-mono font-medium text-primary dark:text-white tracking-tight mb-6">{placedOrderId}</p>
          <p className="text-secondary max-w-md mx-auto mb-9 leading-relaxed text-sm">
            We have received your order and will process it shortly. You will receive a confirmation email with tracking details.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/account" className="px-8 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 shadow-luxe">
              View My Orders
            </Link>
            <Link to="/shop" className="px-8 py-4 border border-ink dark:border-white text-ink dark:text-white rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300">
              Continue Shopping
            </Link>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-[#0a0a0b] max-w-7xl mx-auto px-4 py-8 md:py-12">
      <p className="text-[11px] uppercase tracking-luxe text-gold mb-3">Secure checkout</p>
      <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-balance text-primary dark:text-white mb-8">Checkout</h1>

      {/* Stepper */}
      <div className="flex items-center gap-4 mb-10">
        {['Details', 'Payment', 'Review'].map((label, i) => (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2.5">
              <div className={cn('w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium transition-colors',
                step > i + 1 ? 'bg-gold text-ink' :
                step === i + 1 ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'bg-surface dark:bg-[#151517] text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-dark-border'
              )}>
                {step > i + 1 ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={cn('text-[11px] font-semibold uppercase tracking-[0.2em]', step === i + 1 ? 'text-primary dark:text-white' : 'text-secondary')}>{label}</span>
            </div>
            {i < 2 && <div className={cn('flex-1 h-0.5 rounded-full', step > i + 1 ? 'bg-gold' : 'bg-gray-200 dark:bg-dark-border')} />}
          </React.Fragment>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2">
          {step === 1 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-6 md:p-8">
              <h2 className="font-display text-2xl font-medium tracking-tight mb-7">Contact & Shipping</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <Input {...register('first_name')} label="First Name" placeholder="John" error={errors.first_name?.message} />
                <Input {...register('last_name')} label="Last Name" placeholder="Doe" error={errors.last_name?.message} />
              </div>
              <Input {...register('email')} label="Email" type="email" placeholder="john@example.com" error={errors.email?.message} />
              <Input {...register('phone')} label="Phone" type="tel" placeholder="+92 300 1234567" error={errors.phone?.message} />
              <Input {...register('address_line1')} label="Address" placeholder="House #123, Street 4, Faisal Town" error={errors.address_line1?.message} />
              <Input {...register('address_line2')} label="Apartment / Suite (Optional)" />

              <div className="grid md:grid-cols-3 gap-4 mt-4">
                <Input {...register('city')} label="City" placeholder="Lahore" error={errors.city?.message} />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Province</label>
                  <select {...register('province')} className={cn('w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent bg-white dark:bg-[#151517] dark:border-dark-border', errors.province && 'border-red-500')}>
                    <option value="">Select Province</option>
                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <Input {...register('postal_code')} label="Postal Code" placeholder="54000" error={errors.postal_code?.message} />
              </div>

              <div className="mt-6">
                <Input {...register('country')} label="Country" defaultValue="Pakistan" readOnly />
              </div>

              <div className="mt-6 flex items-center gap-3">
                <input type="checkbox" id="same_billing" {...register('same_billing')} className="accent-gold w-5 h-5" />
                <label htmlFor="same_billing" className="text-sm text-gray-700 dark:text-gray-300">Billing address same as shipping</label>
              </div>

              {!sameBilling && (
                <div className="mt-4 p-4 border border-gray-200 dark:border-dark-border rounded-2xl space-y-4">
                  <Input {...register('billing_address_line1')} label="Billing Address" error={errors.billing_address_line1?.message} />
                  <div className="grid md:grid-cols-3 gap-4">
                    <Input {...register('billing_city')} label="City" error={errors.billing_city?.message} />
                    <Input {...register('billing_province')} label="Province" error={errors.billing_province?.message} />
                    <Input {...register('billing_postal_code')} label="Postal Code" error={errors.billing_postal_code?.message} />
                  </div>
                </div>
              )}

              <button
                onClick={handleSubmit((d) => {
                  // Store step 1 data, move to step 2
                  localStorage.setItem('checkout_step1', JSON.stringify(d))
                  setStep(2)
                })}
                className="w-full bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 mt-7 shadow-luxe"
              >
                Continue to Payment
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white dark:bg-[#151517] border border-gray-200 dark:border-dark-border rounded-3xl p-6 md:p-8">
              <h2 className="font-display text-2xl font-medium tracking-tight mb-7">Payment Method</h2>
              <div className="space-y-4">
                <label className="flex items-center gap-4 p-4 border border-gray-200 dark:border-dark-border rounded-2xl cursor-pointer hover:border-gold transition-colors">
                  <input type="radio" value="cod" {...register('payment_method')} className="accent-gold w-5 h-5" />
                  <div className="flex-1">
                    <p className="font-medium">Cash on Delivery</p>
                    <p className="text-sm text-secondary">Pay when you receive your order</p>
                  </div>
                  <ShieldCheck className="w-6 h-6 text-gold" />
                </label>
                <label className="flex items-center gap-4 p-4 border border-gray-200 dark:border-dark-border rounded-2xl cursor-pointer opacity-60">
                  <input type="radio" value="online" disabled {...register('payment_method')} className="accent-gold w-5 h-5" />
                  <div className="flex-1">
                    <p className="font-medium">Online Payment</p>
                    <p className="text-sm text-secondary">Coming soon — configurable with payment gateway</p>
                  </div>
                  <Lock className="w-5 h-5 text-secondary" />
                </label>
              </div>

              {/* Coupon */}
              <div className="mt-6 p-4 border border-gray-200 dark:border-dark-border rounded-2xl">
                <p className="text-[11px] uppercase tracking-[0.2em] text-gold mb-3">Have a coupon?</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter coupon code"
                    className="flex-1 px-4 py-3 border border-gray-300 dark:border-dark-border rounded-full bg-white dark:bg-[#151517] focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent"
                  />
                  <button
                    onClick={() => applyCouponMutation.mutate(couponCode)}
                    disabled={applyCouponMutation.isPending}
                    className="px-6 py-3 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[12px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-red-500 text-sm mt-3">{couponError}</p>}
                {appliedCoupon && <p className="text-gold text-sm mt-3">Coupon {appliedCoupon} applied! (10% discount)</p>}
              </div>

              <textarea
                {...register('order_notes')}
                placeholder="Order notes (optional)"
                className="w-full mt-4 p-4 border border-gray-300 dark:border-dark-border rounded-2xl bg-white dark:bg-[#151517] focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent resize-none h-20"
              />

              <div className="flex gap-4 mt-7">
                <button onClick={() => setStep(1)} className="flex-1 border border-ink dark:border-white text-ink dark:text-white py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-ink hover:text-white dark:hover:bg-white dark:hover:text-ink transition-all duration-300">
                  Back
                </button>
                <button
                  onClick={handleSubmit(onSubmit)}
                  disabled={isSubmitting || placeOrderMutation.isPending}
                  className="flex-1 bg-ink text-white dark:bg-white dark:text-ink py-4 rounded-full text-[13px] font-semibold uppercase tracking-[0.15em] hover:bg-gold hover:text-white transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 shadow-luxe"
                >
                  {placeOrderMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>Place Order <Lock className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-gold mx-auto mb-4" />
              <h2 className="font-display text-3xl font-medium tracking-tight mb-2">Order Placed Successfully</h2>
              <p className="text-secondary mb-6">Your order number is <span className="font-mono font-medium text-primary dark:text-white">{placedOrderId}</span></p>
              <p className="text-secondary max-w-md mx-auto mb-8">We've sent a confirmation email with your order details. You can track your order status anytime from your account.</p>
              <Link to="/account" className="px-8 py-4 bg-ink text-white dark:bg-white dark:text-ink rounded-full text-[13px] font-semibold uppercase tracking-[0.18em] hover:bg-gold hover:text-white transition-all duration-300 inline-block shadow-luxe">View My Orders</Link>
            </motion.div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="bg-surface dark:bg-[#151517] rounded-3xl p-6 sticky top-24 border border-gray-200 dark:border-dark-border">
            <h2 className="font-display text-2xl font-medium tracking-tight mb-5">Order Summary</h2>
            <div className="space-y-4 mb-5 max-h-64 overflow-y-auto">
              {cart?.items.map(item => {
                const v = item.product_variant
                const img = item.product_image || v?.images?.find((i: any) => i.is_primary)?.url || ''
                const name = item.product_name || v?.product?.name || 'Product'
                const color = item.color ?? v?.color ?? ''
                const size = item.size ?? v?.size ?? ''
                const price = item.price ?? v?.price ?? 0
                return (
                  <div key={item.id} className="flex gap-3">
                    <div className="w-14 h-16 bg-gray-200 dark:bg-dark-surface rounded-xl overflow-hidden flex-shrink-0">
                      {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{name}</p>
                      <p className="text-xs text-secondary uppercase tracking-wider">{[color, size].filter(Boolean).join(' / ')} × {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">{formatPrice(price * item.quantity)}</p>
                  </div>
                )
              })}
            </div>
            <div className="space-y-3 text-sm border-t border-gray-200 dark:border-dark-border pt-5">
              <div className="flex justify-between text-secondary"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between text-secondary"><span>Shipping</span><span>{shippingFee === 0 ? 'Complimentary' : formatPrice(shippingFee)}</span></div>
              {appliedCoupon && <div className="flex justify-between text-gold"><span>Discount</span><span>-{formatPrice(discountAmount)}</span></div>}
              <div className="flex justify-between font-semibold text-base pt-3 border-t border-gray-200 dark:border-dark-border"><span>Total</span><span>{formatPrice(total)}</span></div>
            </div>
            <p className="text-[11px] text-secondary mt-5 flex items-center gap-1.5 uppercase tracking-wider"><Lock className="w-3.5 h-3.5 text-gold" />Secure checkout · SSL encrypted</p>
          </div>
        </div>
      </div>
    </div>
  )
}
