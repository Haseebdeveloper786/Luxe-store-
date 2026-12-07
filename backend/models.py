"""SQLAlchemy Models - LUXE E-Commerce Database Schema"""
import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Boolean, Integer, Float, DateTime, ForeignKey, Table, Enum, JSON
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from database import Base


def uuid_default():
    return str(uuid.uuid4())


# Association table for product tags (many-to-many)
product_tags = Table(
    'product_tags',
    Base.metadata,
    Column('product_id', String, ForeignKey('products.id'), primary_key=True),
    Column('tag', String, primary_key=True),
)


class Profile(Base):
    __tablename__ = 'profiles'

    id = Column(String, primary_key=True, default=uuid_default)
    user_id = Column(String, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True)
    first_name = Column(String, index=True)
    last_name = Column(String)
    phone = Column(String)
    role = Column(String, default='customer')  # customer, admin
    is_active = Column(Boolean, default=True)
    email_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan")
    user = relationship("User", back_populates="profile", uselist=False)


class User(Base):
    __tablename__ = 'users'

    id = Column(String, primary_key=True, default=uuid_default)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    profile = relationship("Profile", back_populates="user", uselist=False)
    orders = relationship("Order", back_populates="user")
    reviews = relationship("Review", back_populates="user")


class Address(Base):
    __tablename__ = 'addresses'

    id = Column(String, primary_key=True, default=uuid_default)
    user_id = Column(String, ForeignKey('profiles.id'), nullable=False)
    type = Column(String, default='shipping')  # shipping, billing
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    address_line1 = Column(String, nullable=False)
    address_line2 = Column(String)
    city = Column(String, nullable=False)
    province = Column(String, nullable=False)
    postal_code = Column(String, nullable=False)
    country = Column(String, default='Pakistan')
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("Profile", back_populates="addresses")


class Category(Base):
    __tablename__ = 'categories'

    id = Column(String, primary_key=True, default=uuid_default)
    name = Column(String, unique=True, nullable=False, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    description = Column(Text)
    image_url = Column(String)
    parent_id = Column(String, ForeignKey('categories.id'))
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    products = relationship("Product", back_populates="category", cascade="all, delete-orphan")
    parent = relationship("Category", remote_side=[id], backref='children')


class Product(Base):
    __tablename__ = 'products'

    id = Column(String, primary_key=True, default=uuid_default)
    category_id = Column(String, ForeignKey('categories.id'), nullable=False)
    name = Column(String, nullable=False, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    description = Column(Text)
    short_description = Column(String)
    is_featured = Column(Boolean, default=False)
    is_new_arrival = Column(Boolean, default=False)
    is_bestseller = Column(Boolean, default=False)
    is_on_sale = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    tags = Column(JSON, default=list)
    fabric = Column(Text)
    care_instructions = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    category = relationship("Category", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan", order_by="ProductImage.sort_order")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    wishlist_items = relationship("WishlistItem", back_populates="product", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="product", cascade="all, delete-orphan")


class ProductImage(Base):
    __tablename__ = 'product_images'

    id = Column(String, primary_key=True, default=uuid_default)
    product_id = Column(String, ForeignKey('products.id'), nullable=False)
    url = Column(String, nullable=False)
    alt_text = Column(String)
    sort_order = Column(Integer, default=0)
    is_primary = Column(Boolean, default=False)

    product = relationship("Product", back_populates="images")


class ProductVariant(Base):
    __tablename__ = 'product_variants'

    id = Column(String, primary_key=True, default=uuid_default)
    product_id = Column(String, ForeignKey('products.id'), nullable=False)
    sku = Column(String, unique=True, nullable=False, index=True)
    color = Column(String, nullable=False)
    size = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    compare_at_price = Column(Float)
    inventory_quantity = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    product = relationship("Product", back_populates="variants")
    images = relationship("VariantImage", back_populates="variant", cascade="all, delete-orphan")
    cart_items = relationship("CartItem", back_populates="product_variant")
    wishlist_items = relationship("WishlistItem", back_populates="product_variant")
    order_items = relationship("OrderItem", back_populates="product_variant")


class VariantImage(Base):
    __tablename__ = 'variant_images'

    id = Column(String, primary_key=True, default=uuid_default)
    variant_id = Column(String, ForeignKey('product_variants.id'), nullable=False)
    url = Column(String, nullable=False)
    is_primary = Column(Boolean, default=False)

    variant = relationship("ProductVariant", back_populates="images")


class Inventory(Base):
    __tablename__ = 'inventory'

    id = Column(String, primary_key=True, default=uuid_default)
    variant_id = Column(String, ForeignKey('product_variants.id'), nullable=False, unique=True)
    quantity = Column(Integer, default=0)
    reserved_quantity = Column(Integer, default=0)
    warehouse_location = Column(String)
    last_restocked = Column(DateTime)

    variant = relationship("ProductVariant")


class Cart(Base):
    __tablename__ = 'carts'

    id = Column(String, primary_key=True, default=uuid_default)
    user_id = Column(String, ForeignKey('users.id'), nullable=True)
    session_id = Column(String, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = 'cart_items'

    id = Column(String, primary_key=True, default=uuid_default)
    cart_id = Column(String, ForeignKey('carts.id'), nullable=False)
    product_variant_id = Column(String, ForeignKey('product_variants.id'), nullable=False)
    quantity = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    cart = relationship("Cart", back_populates="items")
    product_variant = relationship("ProductVariant", back_populates="cart_items")


class Wishlist(Base):
    __tablename__ = 'wishlists'

    id = Column(String, primary_key=True, default=uuid_default)
    user_id = Column(String, ForeignKey('users.id'), nullable=False, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("WishlistItem", back_populates="wishlist", cascade="all, delete-orphan")


class WishlistItem(Base):
    __tablename__ = 'wishlist_items'

    id = Column(String, primary_key=True, default=uuid_default)
    wishlist_id = Column(String, ForeignKey('wishlists.id'), nullable=False)
    product_id = Column(String, ForeignKey('products.id'), nullable=False)
    product_variant_id = Column(String, ForeignKey('product_variants.id'), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    wishlist = relationship("Wishlist", back_populates="items")
    product = relationship("Product", back_populates="wishlist_items")
    product_variant = relationship("ProductVariant", back_populates="wishlist_items")


class Order(Base):
    __tablename__ = 'orders'

    id = Column(String, primary_key=True, default=uuid_default)
    order_number = Column(String, unique=True, nullable=False, index=True)
    user_id = Column(String, ForeignKey('users.id'))
    guest_email = Column(String, index=True)
    status = Column(String, default='pending')  # pending, processing, shipped, delivered, cancelled
    payment_status = Column(String, default='pending')
    payment_method = Column(String, default='cod')
    coupon_id = Column(String, ForeignKey('coupons.id'), nullable=True)
    discount_percentage = Column(Float, default=0)
    subtotal = Column(Float, nullable=False)
    shipping_fee = Column(Float, default=0)
    discount_amount = Column(Float, default=0)
    tax_amount = Column(Float, default=0)
    total = Column(Float, nullable=False)
    currency = Column(String, default='PKR')
    shipping_first_name = Column(String, nullable=False)
    shipping_last_name = Column(String, nullable=False)
    shipping_phone = Column(String, nullable=False)
    shipping_address_line1 = Column(String, nullable=False)
    shipping_address_line2 = Column(String)
    shipping_city = Column(String, nullable=False)
    shipping_province = Column(String, nullable=False)
    shipping_postal_code = Column(String, nullable=False)
    shipping_country = Column(String, default='Pakistan')
    notes = Column(Text)
    tracking_number = Column(String)
    shipped_at = Column(DateTime)
    delivered_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = 'order_items'

    id = Column(String, primary_key=True, default=uuid_default)
    order_id = Column(String, ForeignKey('orders.id'), nullable=False)
    product_variant_id = Column(String, ForeignKey('product_variants.id'), nullable=False)
    product_name = Column(String, nullable=False)
    product_sku = Column(String)
    color = Column(String)
    size = Column(String)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    total_price = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="items")
    product_variant = relationship("ProductVariant", back_populates="order_items")


class Payment(Base):
    __tablename__ = 'payments'

    id = Column(String, primary_key=True, default=uuid_default)
    order_id = Column(String, ForeignKey('orders.id'), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String, default='PKR')
    method = Column(String)  # cod, stripe, jazzcash, easyai
    status = Column(String, default='pending')  # pending, completed, failed, refunded
    transaction_id = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    order = relationship("Order", back_populates="payments")


class Coupon(Base):
    __tablename__ = 'coupons'

    id = Column(String, primary_key=True, default=uuid_default)
    code = Column(String, unique=True, nullable=False, index=True)
    discount_percentage = Column(Integer, nullable=False)
    min_purchase = Column(Float)
    usage_limit = Column(Integer)
    used_count = Column(Integer, default=0)
    expires_at = Column(DateTime)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    order_usages = relationship("CouponUsage", back_populates="coupon")


class CouponUsage(Base):
    __tablename__ = 'coupon_usages'

    id = Column(String, primary_key=True, default=uuid_default)
    coupon_id = Column(String, ForeignKey('coupons.id'), nullable=False)
    order_id = Column(String, ForeignKey('orders.id'))
    user_id = Column(String, ForeignKey('users.id'))
    discount_applied = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    coupon = relationship("Coupon", back_populates="order_usages")


class Review(Base):
    __tablename__ = 'reviews'

    id = Column(String, primary_key=True, default=uuid_default)
    product_id = Column(String, ForeignKey('products.id'), nullable=False)
    user_id = Column(String, ForeignKey('users.id'), nullable=False)
    user_name = Column(String, nullable=False)
    rating = Column(Integer, nullable=False)  # 1-5
    title = Column(String)
    comment = Column(Text)
    is_verified_purchase = Column(Boolean, default=False)
    is_approved = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    product = relationship("Product", back_populates="reviews")
    user = relationship("User", back_populates="reviews")


class NewsletterSubscriber(Base):
    __tablename__ = 'newsletter_subscribers'

    id = Column(String, primary_key=True, default=uuid_default)
    email = Column(String, unique=True, nullable=False, index=True)
    subscribed_at = Column(DateTime, default=datetime.utcnow)


class HeroBanner(Base):
    __tablename__ = 'hero_banners'

    id = Column(String, primary_key=True, default=uuid_default)
    title = Column(String, nullable=False)
    subtitle = Column(String)
    description = Column(Text)
    cta_text = Column(String)
    cta_link = Column(String)
    secondary_cta_text = Column(String)
    secondary_cta_link = Column(String)
    image_url = Column(String, nullable=False)
    mobile_image_url = Column(String)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class StoreSetting(Base):
    __tablename__ = 'store_settings'

    id = Column(String, primary_key=True, default=uuid_default)
    key = Column(String, unique=True, nullable=False, index=True)
    value = Column(Text)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
