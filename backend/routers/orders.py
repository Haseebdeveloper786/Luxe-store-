"""Orders router - checkout, order history"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from jose import jwt

from database import async_session_maker
from models import Order, OrderItem, ProductVariant, Product, ProductImage, Coupon, Cart, CartItem, User, Profile
from schemas import CheckoutRequest, OrderOut, MessageResponse
from config import settings

router = APIRouter(tags=["orders"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def get_user_id_from_token(db: AsyncSession, request: Request) -> str | None:
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
            return payload.get("sub")
        except Exception:
            pass
    return None


@router.post("")
async def create_order(checkout: CheckoutRequest, request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await get_user_id_from_token(db, request)

    # Generate order number
    order_number = f"LX-{datetime.utcnow().strftime('%Y%m%d')}-{str(uuid.uuid4())[:6].upper()}"

    # Calculate totals from cart
    cart_id = request.cookies.get("luxe_session")
    if not cart_id:
        # Try to find by user
        if user_id:
            cart_result = await db.execute(select(Cart).where(Cart.user_id == user_id))
        else:
            raise HTTPException(status_code=400, detail="No cart found")
    else:
        cart_result = await db.execute(select(Cart).where(Cart.session_id == cart_id))
    cart = cart_result.scalar_one_or_none()
    if not cart:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # Get cart items (eager-load the product so pv.product.name doesn't lazy-load)
    cart_items_result = await db.execute(
        select(CartItem, ProductVariant)
        .options(selectinload(ProductVariant.product))
        .join(ProductVariant, ProductVariant.id == CartItem.product_variant_id)
        .where(CartItem.cart_id == cart.id)
    )
    cart_rows = cart_items_result.fetchall()
    if not cart_rows:
        raise HTTPException(status_code=400, detail="Cart is empty")

    subtotal = 0.0
    orders_items = []

    for ci, pv in cart_rows:
        if pv.inventory_quantity < ci.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {pv.product.name}")
        line_total = ci.quantity * pv.price
        subtotal += line_total
        orders_items.append({
            "variant_id": pv.id,
            "product_name": pv.product.name if pv.product else "",
            "sku": pv.sku,
            "color": pv.color,
            "size": pv.size,
            "quantity": ci.quantity,
            "unit_price": pv.price,
            "total_price": line_total,
        })

    # Apply coupon
    discount_amount = 0.0
    discount_pct = 0.0
    if checkout.coupon_code:
        coupon_result = await db.execute(
            select(Coupon).where(Coupon.code == checkout.coupon_code.upper(), Coupon.is_active == True)
        )
        coupon = coupon_result.scalar_one_or_none()
        if coupon:
            if coupon.expires_at and coupon.expires_at < datetime.utcnow():
                raise HTTPException(status_code=400, detail="Coupon has expired")
            if coupon.min_purchase and subtotal < coupon.min_purchase:
                raise HTTPException(status_code=400, detail=f"Minimum purchase of PKR {coupon.min_purchase} required")
            discount_pct = coupon.discount_percentage
            discount_amount = subtotal * (discount_pct / 100)
            if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
                raise HTTPException(status_code=400, detail="Coupon usage limit reached")

    total = subtotal - discount_amount
    shipping_fee = 250.0
    if total >= 5000:
        shipping_fee = 0.0  # Free shipping threshold

    # Create order
    order = Order(
        id=str(uuid.uuid4()),
        order_number=order_number,
        user_id=user_id,
        guest_email=None,
        status="pending",
        payment_status="pending",
        payment_method=checkout.payment_method,
        coupon_id=coupon.id if coupon else None,
        discount_percentage=discount_pct,
        subtotal=round(subtotal, 2),
        shipping_fee=round(shipping_fee, 2),
        discount_amount=round(discount_amount, 2),
        tax_amount=0.0,
        total=round(total + shipping_fee, 2),
        currency="PKR",
        shipping_first_name=checkout.shipping.first_name,
        shipping_last_name=checkout.shipping.last_name,
        shipping_phone=checkout.shipping.phone,
        shipping_address_line1=checkout.shipping.address_line1,
        shipping_address_line2=checkout.shipping.address_line2,
        shipping_city=checkout.shipping.city,
        shipping_province=checkout.shipping.province,
        shipping_postal_code=checkout.shipping.postal_code,
        shipping_country=checkout.shipping.country,
        notes=checkout.shipping.notes,
    )
    db.add(order)
    await db.flush()

    # Create order items & decrement inventory
    for oi_data in orders_items:
        oi = OrderItem(
            id=str(uuid.uuid4()),
            order_id=order.id,
            product_variant_id=oi_data["variant_id"],
            product_name=oi_data["product_name"],
            product_sku=oi_data["sku"],
            color=oi_data["color"],
            size=oi_data["size"],
            quantity=oi_data["quantity"],
            unit_price=oi_data["unit_price"],
            total_price=oi_data["total_price"],
        )
        db.add(oi)
        # Decrement inventory
        pv_result = await db.execute(select(ProductVariant).where(ProductVariant.id == oi_data["variant_id"]))
        pv = pv_result.scalar_one()
        pv.inventory_quantity -= oi_data["quantity"]

    # Increment coupon usage
    if coupon:
        coupon.used_count += 1

    # Clear cart
    await db.execute(CartItem.__table__.delete().where(CartItem.cart_id == cart.id))

    await db.commit()
    await db.refresh(order)

    return {"order_number": order.order_number, "message": "Order placed successfully"}


@router.get("")
async def list_orders(request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await get_user_id_from_token(db, request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    result = await db.execute(
        select(Order).where(Order.user_id == user_id).order_by(Order.created_at.desc()).limit(20)
    )
    orders = result.scalars().all()
    return [await _order_to_dict(o, db) for o in orders]


@router.get("/{order_ref}")
async def get_order(order_ref: str, request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await get_user_id_from_token(db, request)

    # Accept either the UUID order id or the human-readable order number (LX-...).
    if order_ref.startswith("LX-"):
        result = await db.execute(select(Order).where(Order.order_number == order_ref))
    else:
        result = await db.execute(select(Order).where(Order.id == order_ref))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    # Allow access if user owns it or is admin
    if order.user_id != user_id:
        if user_id:
            profile_result = await db.execute(select(Profile).where(Profile.user_id == user_id))
            profile = profile_result.scalar_one_or_none()
            if not profile or profile.role != 'admin':
                raise HTTPException(status_code=403, detail="Access denied")

    return await _order_to_dict(order, db)


async def _order_to_dict(order, db: AsyncSession) -> dict:
    items_result = await db.execute(
        select(OrderItem).where(OrderItem.order_id == order.id)
    )
    items = items_result.scalars().all()

    # Preload variant -> product -> images so items can be enriched cheaply.
    variant_ids = [i.product_variant_id for i in items if i.product_variant_id]
    variant_map: dict = {}
    image_map: dict = {}
    slug_map: dict = {}
    if variant_ids:
        v_res = await db.execute(
            select(ProductVariant)
            .options(
                selectinload(ProductVariant.product).selectinload(Product.images),
                selectinload(ProductVariant.images),
            )
            .where(ProductVariant.id.in_(variant_ids))
        )
        for v in v_res.scalars().all():
            variant_map[v.id] = v
            slug_map[v.id] = v.product.slug if v.product else None
            img_url = None
            if v.images:
                img_url = v.images[0].url
            elif v.product and v.product.images:
                img_url = v.product.images[0].url
            image_map[v.id] = img_url

    return {
        "id": order.id,
        "order_number": order.order_number,
        "status": order.status,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "subtotal": order.subtotal,
        "shipping_fee": order.shipping_fee,
        "discount_amount": order.discount_amount,
        "tax_amount": order.tax_amount,
        "total": order.total,
        "currency": order.currency,
        "shipping_first_name": order.shipping_first_name,
        "shipping_last_name": order.shipping_last_name,
        "shipping_phone": order.shipping_phone,
        "shipping_address_line1": order.shipping_address_line1,
        "shipping_address_line2": order.shipping_address_line2,
        "shipping_city": order.shipping_city,
        "shipping_province": order.shipping_province,
        "shipping_postal_code": order.shipping_postal_code,
        "notes": order.notes,
        "tracking_number": order.tracking_number,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "items": [{
            "id": i.id,
            "product_name": i.product_name,
            "color": i.color,
            "size": i.size,
            "quantity": i.quantity,
            "unit_price": i.unit_price,
            "total_price": i.total_price,
            "product_image": image_map.get(i.product_variant_id),
            "product_slug": slug_map.get(i.product_variant_id),
        } for i in items],
    }
