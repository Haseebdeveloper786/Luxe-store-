"""Pydantic Schemas for request/response validation"""
from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum


# --- Auth ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    confirm_password: str
    first_name: str
    last_name: str = ""
    phone: Optional[str] = None

    @validator('confirm_password')
    def passwords_match(cls, v, values):
        if 'password' in values and v != values['password']:
            raise ValueError('Passwords do not match')
        return v


class LoginRequest(BaseModel):
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    password: str


class GoogleAuthRequest(BaseModel):
    id_token: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ChangePasswordRequest(BaseModel):
    token: str
    new_password: str
    confirm_password: str

    @validator('confirm_password')
    def passwords_match(cls, v, values):
        if 'new_password' in values and v != values['new_password']:
            raise ValueError('Passwords do not match')
        return v


# --- Products ---
class ProductVariantCreate(BaseModel):
    sku: str
    color: str
    size: str
    price: float
    compare_at_price: Optional[float] = None
    inventory_quantity: int = 0


class ProductCreate(BaseModel):
    category_id: str
    name: str
    slug: str
    description: Optional[str] = None
    short_description: Optional[str] = None
    is_featured: bool = False
    is_new_arrival: bool = False
    is_bestseller: bool = False
    is_on_sale: bool = False
    is_active: bool = True
    tags: List[str] = []
    fabric: Optional[str] = None
    care_instructions: Optional[str] = None
    variants: List[ProductVariantCreate] = []
    images: List[dict] = []


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    short_description: Optional[str] = None
    is_featured: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    is_bestseller: Optional[bool] = None
    is_on_sale: Optional[bool] = None
    is_active: Optional[bool] = None
    tags: Optional[List[str]] = None
    fabric: Optional[str] = None
    care_instructions: Optional[str] = None
    category_id: Optional[str] = None


class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    parent_id: Optional[str] = None
    sort_order: int = 0


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


# --- Cart ---
class CartItemCreate(BaseModel):
    product_variant_id: str
    quantity: int = 1


class CartItemResponse(BaseModel):
    id: str
    product_variant_id: str
    quantity: int
    price: float
    color: str
    size: str
    sku: str
    product_name: str
    product_slug: str
    product_image: Optional[str] = None

    class Config:
        from_attributes = True


class CartResponse(BaseModel):
    id: str
    items: List[CartItemResponse] = []
    subtotal: float
    item_count: int


# --- Checkout / Orders ---
class ShippingDetails(BaseModel):
    first_name: str
    last_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    province: str
    postal_code: str
    country: str = "Pakistan"
    notes: Optional[str] = None


class CheckoutRequest(BaseModel):
    payment_method: str = "cod"
    shipping: ShippingDetails
    coupon_code: Optional[str] = None


class OrderItemOut(BaseModel):
    id: str
    product_name: str
    color: str
    size: str
    quantity: int
    unit_price: float
    total_price: float

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: str
    order_number: str
    status: str
    payment_method: str
    payment_status: str
    subtotal: float
    shipping_fee: float
    discount_amount: float
    tax_amount: float
    total: float
    currency: str
    shipping_first_name: str
    shipping_last_name: str
    shipping_phone: str
    shipping_address_line1: str
    shipping_city: str
    shipping_province: str
    shipping_postal_code: str
    items: List[OrderItemOut] = []
    created_at: datetime

    class Config:
        from_attributes = True


# --- Coupons ---
class CouponCreate(BaseModel):
    code: str
    discount_percentage: int = Field(..., ge=1, le=100)
    min_purchase: Optional[float] = None
    days_until_expiry: Optional[int] = None
    expires_at: Optional[datetime] = None


class CouponValidateRequest(BaseModel):
    code: str
    subtotal: float = 0.0


class CouponValidateResponse(BaseModel):
    valid: bool
    message: str = ""
    discount_percentage: Optional[int] = None


# --- Reviews ---
class ReviewCreate(BaseModel):
    product_id: str
    rating: int = Field(..., ge=1, le=5)
    title: Optional[str] = None
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: str
    user_name: str
    rating: int
    title: Optional[str]
    comment: Optional[str]
    is_verified_purchase: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Admin ---
class UpdateStatusRequest(BaseModel):
    status: str
    tracking_number: Optional[str] = None


class StatsData(BaseModel):
    total_revenue: float
    total_orders: int
    total_products: int
    total_customers: int
    recent_orders: List[Any] = []
    today_revenue: float = 0.0
    yesterday_revenue: float = 0.0
    week_revenue: float = 0.0
    month_revenue: float = 0.0
    pending_orders: int = 0
    low_stock: int = 0
    today_orders: int = 0


class CustomerSummary(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    role: str = "customer"
    orders_count: int
    total_spent: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AdminPasswordResetRequest(BaseModel):
    email: EmailStr
    current_password: str
    new_password: str = Field(..., min_length=8)


# --- General ---
class MessageResponse(BaseModel):
    message: str
