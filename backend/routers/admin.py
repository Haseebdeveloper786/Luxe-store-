"""Admin router - stats, products, categories, orders, customers, coupons, banners, settings"""
import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, delete
from typing import List, Optional

from database import async_session_maker
from models import (Product, Category, Order, OrderItem, CartItem, Cart, User, Profile,
                    Address, ProductImage, ProductVariant, Inventory, Coupon, HeroBanner,
                    StoreSetting, Review, Wishlist, WishlistItem, NewsletterSubscriber)
from schemas import (ProductUpdate, CategoryUpdate, UpdateStatusRequest, StatsData,
                     CustomerSummary, CouponCreate, MessageResponse, AdminPasswordResetRequest)
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
from config import settings

router = APIRouter(tags=["admin"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def _get_admin_user(request: Request, db: AsyncSession):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split(" ", 1)[1]
    try:
        from jose import jwt
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise ValueError("Missing sub in token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

    profile_result = await db.execute(select(Profile).where(Profile.user_id == user_id))
    profile = profile_result.scalar_one_or_none()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return profile


@router.post("/reset-admin-password", response_model=MessageResponse)
async def admin_reset_password(body: AdminPasswordResetRequest, request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    profile_result = await db.execute(select(Profile).where(Profile.user_id == user.id))
    profile = profile_result.scalar_one_or_none()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Not an admin user")
    # Require current password for verification
    if not pwd_context.verify(body.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    user.hashed_password = pwd_context.hash(body.new_password)
    await db.commit()
    return MessageResponse(message="Admin password reset successfully")


# ─── Dashboard Stats ────────────────────────────────────────
@router.get("/stats")
async def get_stats(request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)

    try:
        from datetime import datetime, timedelta
        from sqlalchemy import select, func
        from models import Order, ProductVariant, User, Product
        from schemas import StatsData

        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        yesterday_start = today_start - timedelta(days=1)
        week_start = today_start - timedelta(days=7)
        month_start = today_start.replace(day=1)

        r = await db.execute(
            select(func.sum(Order.total)).where(
                Order.status.in_(["shipped", "delivered"])))
        total_revenue = float(r.scalar_one() or 0)

        r = await db.execute(
            select(func.sum(Order.total)).where(
                Order.status.in_(["shipped", "delivered"]), Order.created_at >= today_start))
        today_revenue = float(r.scalar_one() or 0)

        r = await db.execute(
            select(func.sum(Order.total)).where(
                Order.status.in_(["shipped", "delivered"]), Order.created_at >= yesterday_start))
        yesterday_revenue = float(r.scalar_one() or 0)

        r = await db.execute(
            select(func.sum(Order.total)).where(
                Order.status.in_(["shipped", "delivered"]), Order.created_at >= week_start))
        week_revenue = float(r.scalar_one() or 0)

        r = await db.execute(
            select(func.sum(Order.total)).where(
                Order.status.in_(["shipped", "delivered"]), Order.created_at >= month_start))
        month_revenue = float(r.scalar_one() or 0)

        r = await db.execute(select(func.count(Order.id)))
        total_orders = r.scalar_one() or 0

        r = await db.execute(
            select(func.count(Order.id)).where(Order.created_at >= today_start))
        today_orders = r.scalar_one() or 0

        r = await db.execute(
            select(func.count(Order.id)).where(Order.status.in_(["pending", "processing"])))
        pending_orders = r.scalar_one() or 0

        r = await db.execute(
            select(func.count(ProductVariant.id)).where(
                ProductVariant.inventory_quantity <= 5, ProductVariant.is_active == True))
        low_stock = r.scalar_one() or 0

        r = await db.execute(select(func.count(User.id)))
        total_customers = r.scalar_one() or 0

        r = await db.execute(
            select(func.count(Product.id)).where(Product.is_active == True))
        total_products = r.scalar_one() or 0

        r = await db.execute(
            select(Order).order_by(Order.created_at.desc()).limit(10))
        recent_orders_list = [{
            "id": o.id, "order_number": o.order_number, "status": o.status,
            "total": o.total, "currency": o.currency,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        } for o in r.scalars().all()]

        return StatsData(
            total_revenue=total_revenue, today_revenue=today_revenue,
            yesterday_revenue=yesterday_revenue, week_revenue=week_revenue,
            month_revenue=month_revenue,
            total_orders=total_orders, today_orders=today_orders,
            pending_orders=pending_orders, low_stock=low_stock,
            total_customers=total_customers, total_products=total_products,
            recent_orders=recent_orders_list,
        )
    except HTTPException:
        raise
    except Exception:
        logger = __import__('logging').getLogger(__name__)
        logger.exception("Error fetching admin stats")
        raise


# ─── Products ───────────────────────────────────────────────
@router.get("/products")
async def admin_list_products(page: int = Query(1, ge=1), limit: int = Query(50, le=200),
                              request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    total = (await db.execute(select(func.count(Product.id)))).scalar_one() or 0
    result = await db.execute(
        select(Product).order_by(Product.created_at.desc())
        .offset((page - 1) * limit).limit(limit))
    products = result.scalars().all()
    data = []
    for p in products:
        pd = _prod_to_dict(p)
        # Category
        cat_result = await db.execute(select(Category).where(Category.id == p.category_id))
        cat = cat_result.scalar_one_or_none()
        pd["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
        # Images (eager, awaited — no lazy load on async session)
        img_result = await db.execute(
            select(ProductImage).where(ProductImage.product_id == p.id).order_by(ProductImage.sort_order))
        pd["images"] = [{"id": i.id, "url": i.url, "is_primary": i.is_primary} for i in img_result.scalars().all()]
        # Variants (eager, awaited)
        var_result = await db.execute(
            select(ProductVariant).where(ProductVariant.product_id == p.id).order_by(ProductVariant.price))
        variants = var_result.scalars().all()
        pd["variants"] = [{
            "id": v.id, "sku": v.sku, "color": v.color, "size": v.size,
            "price": v.price, "compare_at_price": v.compare_at_price,
            "inventory_quantity": v.inventory_quantity, "is_active": v.is_active,
        } for v in variants]
        data.append(pd)
    return {"data": data, "total": total, "page": page, "limit": limit}


@router.put("/products/{product_id}", response_model=MessageResponse)
async def admin_update_product(product_id: str, body: ProductUpdate,
                               request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if hasattr(product, field):
            setattr(product, field, value)
    await db.commit()
    return MessageResponse(message="Product updated successfully")


@router.post("/products", response_model=MessageResponse)
async def admin_create_product(body: dict, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    variants_data = body.get("variants", [])
    images_data = body.get("images", [])
    new_product = Product(
        id=str(uuid.uuid4()),
        category_id=body.get("category_id", ""),
        name=body.get("name", ""),
        slug=body.get("slug", ""),
        description=body.get("description"),
        short_description=body.get("short_description"),
        is_featured=body.get("is_featured", False),
        is_new_arrival=body.get("is_new_arrival", False),
        is_bestseller=body.get("is_bestseller", False),
        is_on_sale=body.get("is_on_sale", False),
        is_active=body.get("is_active", True),
        tags=body.get("tags", []),
        fabric=body.get("fabric"),
        care_instructions=body.get("care_instructions"),
    )
    # Compute low_price/high_price from variants
    prices = [v.get("price", 0) for v in variants_data]
    compare_prices = [v.get("compare_at_price", 0) for v in variants_data]
    new_product.low_price = min(prices) if prices else None
    new_product.high_price = max(prices) if prices else None

    db.add(new_product)
    await db.flush()  # assign ID

    for vi_data in variants_data:
        new_variant = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=new_product.id,
            sku=vi_data.get("sku", f"SKU-{str(uuid.uuid4())[:8]}"),
            color=vi_data.get("color", ""),
            size=vi_data.get("size", ""),
            price=vi_data.get("price", 0),
            compare_at_price=vi_data.get("compare_at_price"),
            inventory_quantity=vi_data.get("inventory_quantity", 0),
            is_active=True,
        )
        db.add(new_variant)

    for img_data in images_data:
        new_image = ProductImage(
            id=str(uuid.uuid4()),
            product_id=new_product.id,
            url=img_data.get("url", ""),
            sort_order=len(images_data),
        )
        db.add(new_image)

    await db.commit()
    return MessageResponse(message="Product created successfully")


@router.delete("/products/{product_id}", response_model=MessageResponse)
async def admin_delete_product(product_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    await db.delete(product)
    await db.commit()
    return MessageResponse(message="Product deleted")


def _prod_to_dict(p) -> dict:
    # Base scalar fields only. Nested `category` / `images` / `variants`
    # (and derived `low_price` / `high_price`) are attached by the caller via
    # explicit awaited queries — accessing relationships on an async-loaded
    # object outside a greenlet raises MissingGreenlet.
    return {
        "id": p.id, "category_id": p.category_id, "name": p.name, "slug": p.slug,
        "description": p.description, "short_description": p.short_description,
        "is_featured": p.is_featured, "is_new_arrival": p.is_new_arrival,
        "is_bestseller": p.is_bestseller, "is_on_sale": p.is_on_sale,
        "is_active": p.is_active, "tags": p.tags or [],
        "fabric": p.fabric, "care_instructions": p.care_instructions,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


# ─── Categories ──────────────────────────────────────────────
@router.get("/categories")
async def admin_list_categories(request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Category).order_by(Category.sort_order))
    cats = result.scalars().all()
    return [{"id": c.id, "name": c.name, "slug": c.slug, "description": c.description,
             "image_url": c.image_url, "sort_order": c.sort_order, "is_active": c.is_active}
            for c in cats]


@router.post("/categories", response_model=MessageResponse)
async def admin_create_category(body: dict, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    new_cat = Category(
        id=str(uuid.uuid4()), name=body.get("name", ""), slug=body.get("slug", ""),
        description=body.get("description", ""), image_url=body.get("image_url"),
        sort_order=body.get("sort_order", 0), is_active=body.get("is_active", True),
    )
    db.add(new_cat)
    await db.commit()
    return MessageResponse(message="Category created")


@router.put("/categories/{category_id}", response_model=MessageResponse)
async def admin_update_category(category_id: str, body: CategoryUpdate,
                                request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if hasattr(cat, field):
            setattr(cat, field, value)
    await db.commit()
    return MessageResponse(message="Category updated")


@router.delete("/categories/{category_id}", response_model=MessageResponse)
async def admin_delete_category(category_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Category).where(Category.id == category_id))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    await db.delete(cat)
    await db.commit()
    return MessageResponse(message="Category deleted")


# ─── Orders ────────────────────────────────────────────────
@router.get("/orders")
async def admin_list_orders(status: Optional[str] = Query(None), search: Optional[str] = Query(None),
                            page: int = Query(1, ge=1), limit: int = Query(50, le=200),
                            request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    filters = []
    if status:
        filters.append(Order.status == status)
    if search:
        filters.append(or_(Order.order_number.ilike(f"%{search}%"), Order.shipping_first_name.ilike(f"%{search}%")))
    base_query = select(Order)
    if filters:
        base_query = base_query.where(*filters)
    total = (await db.execute(select(func.count()).select_from(base_query.subquery()))).scalar_one()

    result = await db.execute(base_query.order_by(Order.created_at.desc())
                              .offset((page - 1) * limit).limit(limit))
    orders = result.scalars().all()
    return {"data": [_order_summary(o) for o in orders], "total": total, "page": page, "limit": limit}


@router.get("/orders/{order_id}")
async def admin_get_order(order_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Order).options(__import__('sqlalchemy.orm', fromlist=['selectinload']).selectinload(Order.items)).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    items_result = await db.execute(select(OrderItem).where(OrderItem.order_id == order.id))
    items = items_result.scalars().all()
    data = _order_summary(order)
    data["items"] = [{
        "id": i.id, "product_name": i.product_name, "product_sku": i.product_sku,
        "color": i.color, "size": i.size, "quantity": i.quantity,
        "unit_price": i.unit_price, "total_price": i.total_price,
    } for i in items]
    data["shipping_address_line1"] = order.shipping_address_line1
    data["shipping_address_line2"] = order.shipping_address_line2
    data["shipping_city"] = order.shipping_city
    data["shipping_province"] = order.shipping_province
    data["shipping_postal_code"] = order.shipping_postal_code
    data["notes"] = order.notes
    data["tracking_number"] = order.tracking_number
    return data


@router.patch("/orders/{order_id}/status", response_model=MessageResponse)
async def admin_update_order_status(order_id: str, body: UpdateStatusRequest,
                                    request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.status = body.status
    if body.tracking_number:
        order.tracking_number = body.tracking_number
    await db.commit()
    return MessageResponse(message="Order status updated")


# ─── Customers ──────────────────────────────────────────────
@router.get("/customers")
async def admin_list_customers(search: Optional[str] = Query(None), page: int = Query(1, ge=1),
                               limit: int = Query(50, le=200),
                               request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    q = select(User).join(Profile, Profile.user_id == User.id)
    filters = []
    if search:
        filters.append(or_(User.email.ilike(f"%{search}%"), Profile.first_name.ilike(f"%{search}%"),
                          Profile.last_name.ilike(f"%{search}%")))
    if filters:
        q = q.where(*filters)
    total = (await db.execute(select(func.count(User.id)).select_from(q.subquery()))).scalar_one()

    result = await db.execute(q.offset((page-1)*limit).limit(limit).order_by(User.created_at.desc()))
    users = result.scalars().all()
    data = []
    for u in users:
        p_result = await db.execute(select(Profile).where(Profile.user_id == u.id))
        profile = p_result.scalar_one_or_none()
        oc = (await db.execute(
            select(func.count(Order.id)).where(Order.user_id == u.id))).scalar_one() or 0
        spent = (await db.execute(
            select(func.coalesce(func.sum(Order.total), 0)).where(
                Order.user_id == u.id, Order.status.in_(["shipped", "delivered"])))).scalar_one() or 0
        data.append(CustomerSummary(
            id=u.id, first_name=profile.first_name or "", last_name=profile.last_name or "",
            email=u.email, phone=profile.phone, role=profile.role or "customer",
            orders_count=oc, total_spent=float(spent),
            created_at=u.created_at,
        ))
    return {"data": data, "total": total, "page": page, "limit": limit}


# ─── Coupons CRUD ──────────────────────────────────────────
@router.get("/coupons")
async def admin_list_coupons(limit: int = Query(200, le=500),
                             request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Coupon).order_by(Coupon.created_at.desc()).limit(limit))
    coupons = result.scalars().all()
    return [{"id": c.id, "code": c.code, "discount_percentage": c.discount_percentage,
             "min_purchase": c.min_purchase, "expires_at": c.expires_at.isoformat() if c.expires_at else None,
             "usage_limit": c.usage_limit, "used_count": c.used_count, "is_active": c.is_active}
            for c in coupons]


@router.post("/coupons", response_model=MessageResponse)
async def admin_create_coupon(body: CouponCreate, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    existing = await db.execute(select(Coupon).where(Coupon.code == body.code.upper()))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    new_coupon = Coupon(
        id=str(uuid.uuid4()), code=body.code.upper(),
        discount_percentage=body.discount_percentage, min_purchase=body.min_purchase,
        usage_limit=body.usage_limit, is_active=True,
    )
    db.add(new_coupon)
    await db.commit()
    return MessageResponse(message="Coupon created", id=new_coupon.id, code=new_coupon.code)


@router.delete("/coupons/{coupon_id}", response_model=MessageResponse)
async def admin_delete_coupon(coupon_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(Coupon).where(Coupon.id == coupon_id))
    coupon = result.scalar_one_or_none()
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    await db.delete(coupon)
    await db.commit()
    return MessageResponse(message="Coupon deleted")


# ─── Banners ───────────────────────────────────────────────
@router.get("/banners")
async def admin_list_banners(request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).order_by(HeroBanner.sort_order))
    banners = result.scalars().all()
    return [{"id": b.id, "title": b.title, "subtitle": b.subtitle, "description": b.description,
             "cta_text": b.cta_text, "cta_link": b.cta_link,
             "secondary_cta_text": b.secondary_cta_text, "secondary_cta_link": b.secondary_cta_link,
             "image_url": b.image_url, "mobile_image_url": b.mobile_image_url,
             "sort_order": b.sort_order, "is_active": b.is_active}
            for b in banners]


@router.post("/banners", response_model=MessageResponse)
async def admin_create_banner(body: dict, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    new_banner = HeroBanner(
        id=str(uuid.uuid4()), title=body.get("title", ""), subtitle=body.get("subtitle", ""),
        description=body.get("description"), cta_text=body.get("cta_text"), cta_link=body.get("cta_link"),
        secondary_cta_text=body.get("secondary_cta_text"), secondary_cta_link=body.get("secondary_cta_link"),
        image_url=body.get("image_url", ""), mobile_image_url=body.get("mobile_image_url"),
        sort_order=body.get("sort_order", 0), is_active=body.get("is_active", True),
    )
    db.add(new_banner)
    await db.commit()
    return MessageResponse(message="Banner created")


@router.put("/banners/{banner_id}", response_model=MessageResponse)
async def admin_update_banner(banner_id: str, body: dict,
                              request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).where(HeroBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    for field in ["title", "subtitle", "description", "cta_text", "cta_link",
                  "secondary_cta_text", "secondary_cta_link", "image_url", "mobile_image_url",
                  "sort_order", "is_active"]:
        if field in body:
            setattr(banner, field, body[field])
    await db.commit()
    return MessageResponse(message="Banner updated")


@router.delete("/banners/{banner_id}", response_model=MessageResponse)
async def admin_delete_banner(banner_id: str, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).where(HeroBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    await db.delete(banner)
    await db.commit()
    return MessageResponse(message="Banner deleted")


# ─── Settings ──────────────────────────────────────────────
@router.get("/settings")
async def admin_get_settings(request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(StoreSetting))
    settings_list = result.scalars().all()
    return {s.key: s.value for s in settings_list}


@router.put("/settings", response_model=MessageResponse)
async def admin_update_settings(body: dict, request: Request = None, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    for key, value in body.items():
        result = await db.execute(select(StoreSetting).where(StoreSetting.key == key))
        setting = result.scalar_one_or_none()
        if setting:
            setting.value = str(value)
        else:
            db.add(StoreSetting(id=str(uuid.uuid4()), key=key, value=str(value)))
    await db.commit()
    return MessageResponse(message="Settings updated")


# ─── Helpers ────────────────────────────────────────────────
def _order_summary(o) -> dict:
    return {
        "id": o.id, "order_number": o.order_number, "status": o.status,
        "payment_method": o.payment_method, "subtotal": o.subtotal,
        "shipping_fee": o.shipping_fee, "discount_amount": o.discount_amount,
        "tax_amount": o.tax_amount, "total": o.total, "currency": o.currency,
        "shipping_first_name": o.shipping_first_name,
        "shipping_last_name": o.shipping_last_name,
        "shipping_phone": o.shipping_phone,
        "tracking_number": o.tracking_number,
        "shipped_at": o.shipped_at.isoformat() if o.shipped_at else None,
        "delivered_at": o.delivered_at.isoformat() if o.delivered_at else None,
        "created_at": o.created_at.isoformat() if o.created_at else None,
    }
