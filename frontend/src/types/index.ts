export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  image_url?: string
  parent_id?: string
  is_active?: boolean
  sort_order?: number
  product_count?: number
  children?: Category[]
  created_at: string
  updated_at: string
}

export interface ProductImage {
  id: string
  product_id: string
  url: string
  alt_text?: string
  sort_order: number
  is_primary: boolean
}

export interface ProductVariant {
  id: string
  product_id: string
  sku: string
  color: string
  size: string
  price: number
  compare_at_price?: number
  inventory_quantity: number
  is_active: boolean
  images: ProductImage[]
  product?: Product
}

export interface Product {
  id: string
  category_id: string
  slug: string
  name: string
  category_slug?: string
  description?: string
  short_description?: string
  is_featured: boolean
  is_new_arrival: boolean
  is_bestseller: boolean
  is_on_sale: boolean
  is_active: boolean
  tags: string[]
  fabric?: string
  care_instructions?: string
  created_at: string
  updated_at: string
  category?: Category
  images: ProductImage[]
  variants: ProductVariant[]
}

export interface CartItem {
  id: string
  product_variant_id: string
  quantity: number
  price: number
  color?: string
  size?: string
  sku?: string
  product_name?: string
  product_slug?: string
  product_image?: string | null
  product_variant?: ProductVariant
}

export interface Cart {
  id: string
  user_id?: string
  session_id?: string
  items: CartItem[]
  created_at: string
  updated_at: string
}

export interface Address {
  id: string
  user_id: string
  type: 'shipping' | 'billing'
  first_name: string
  last_name: string
  phone: string
  address_line1: string
  address_line2?: string
  city: string
  province: string
  postal_code: string
  country: string
  is_default: boolean
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  product_name: string
  color: string
  size: string
  quantity: number
  unit_price: number
  total_price: number
  product_image?: string | null
  product_slug?: string | null
}

export interface Order {
  id: string
  order_number: string
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded'
  payment_method: 'cod' | 'online'
  subtotal: number
  shipping_fee: number
  discount_amount: number
  tax_amount: number
  total: number
  currency: string
  shipping_first_name?: string
  shipping_last_name?: string
  shipping_phone?: string
  shipping_address_line1?: string
  shipping_address_line2?: string
  shipping_city?: string
  shipping_province?: string
  shipping_postal_code?: string
  notes?: string
  tracking_number?: string
  created_at: string
  updated_at?: string
  items: OrderItem[]
}

export interface Coupon {
  id: string
  code: string
  type: 'fixed' | 'percentage'
  value: number
  min_purchase?: number
  max_discount?: number
  usage_limit?: number
  used_count: number
  expires_at?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Review {
  id: string
  product_id: string
  user_id: string
  user_name: string
  rating: number
  title?: string
  comment?: string
  is_verified_purchase: boolean
  is_approved: boolean
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  email: string
  first_name: string
  last_name: string
  phone?: string
  role: 'customer' | 'admin'
  is_active: boolean
  email_verified: boolean
  created_at: string
  updated_at: string
}

export interface HeroBanner {
  id: string
  title: string
  subtitle?: string
  description?: string
  cta_text: string
  cta_link: string
  secondary_cta_text?: string
  secondary_cta_link?: string
  image_url: string
  mobile_image_url?: string
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface StoreSettings {
  id: string
  store_name: string
  store_tagline?: string
  contact_email: string
  contact_phone?: string
  address?: string
  currency: string
  tax_rate: number
  free_shipping_threshold?: number
  standard_shipping_fee: number
  express_shipping_fee: number
  social_links: Record<string, string>
  meta_title?: string
  meta_description?: string
  created_at: string
  updated_at: string
}

export interface WishlistItem {
  id: string
  product_variant_id: string
  product: {
    id: string
    name: string
    slug: string
    price: number
    color: string
    size: string
    images: { url: string; is_primary: boolean }[]
  }
  added_at?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export interface ApiResponse<T> {
  data: T
  message?: string
}
