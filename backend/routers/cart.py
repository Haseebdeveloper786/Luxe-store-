"""Cart router - session-based shopping cart"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt

from database import async_session_maker
from models import Cart, CartItem, ProductVariant, Product, ProductImage, User
from schemas import CartItemCreate, CartResponse
from config import settings

router = APIRouter(tags=["cart"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def get_cart(db: AsyncSession, request: Request):
    """Get or create cart for user/session."""
    auth_header = request.headers.get("Authorization")
    user_id = None

    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1]
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
            user_id = payload.get("sub")
        except Exception:
            pass

    if user_id:
        # Authenticated user - find or create their cart
        result = await db.execute(select(Cart).where(Cart.user_id == user_id))
        cart = result.scalar_one_or_none()
        if not cart:
            cart_id = str(uuid.uuid4())
            cart = Cart(id=cart_id, user_id=user_id)
            db.add(cart)
            await db.commit()
            await db.refresh(cart)
        return cart
    else:
        # Guest - use session cookie
        session_id = request.cookies.get("luxe_session")
        if not session_id:
            session_id = str(uuid.uuid4())
        result = await db.execute(select(Cart).where(Cart.session_id == session_id))
        cart = result.scalar_one_or_none()
        if not cart:
            cart_id = str(uuid.uuid4())
            cart = Cart(id=cart_id, session_id=session_id)
            db.add(cart)
            await db.commit()
            await db.refresh(cart)
        return cart


async def _build_cart_response(db: AsyncSession, cart: Cart) -> dict:
    """Build the cart response with async-safe eager loading (no lazy loads)."""
    result = await db.execute(
        select(CartItem, ProductVariant).join(
            ProductVariant, ProductVariant.id == CartItem.product_variant_id
        ).where(CartItem.cart_id == cart.id)
    )
    rows = result.fetchall()

    # Bulk-load products for all variants in one query
    product_ids = list({pv.product_id for _, pv in rows})
    products: dict[str, Product] = {}
    if product_ids:
        prod_result = await db.execute(select(Product).where(Product.id.in_(product_ids)))
        products = {p.id: p for p in prod_result.scalars().all()}

    # Bulk-load primary images for all products in one query
    images: dict[str, str] = {}
    if product_ids:
        img_result = await db.execute(
            select(ProductImage).where(ProductImage.product_id.in_(product_ids))
        )
        for img in img_result.scalars().all():
            # Keep the primary image; fall back to first by sort order
            existing = images.get(img.product_id)
            if img.is_primary or existing is None:
                images[img.product_id] = img.url

    cart_items_out = []
    subtotal = 0.0
    for ci, pv in rows:
        product = products.get(pv.product_id)
        subtotal += ci.quantity * pv.price
        cart_items_out.append({
            "id": ci.id,
            "product_variant_id": ci.product_variant_id,
            "quantity": ci.quantity,
            "price": pv.price,
            "color": pv.color,
            "size": pv.size,
            "sku": pv.sku,
            "product_name": product.name if product else "",
            "product_slug": product.slug if product else "",
            "product_image": images.get(pv.product_id),
        })

    return {
        "id": cart.id,
        "items": cart_items_out,
        "subtotal": round(subtotal, 2),
        "item_count": sum(ci.quantity for ci, _ in rows),
    }


@router.get("", response_model=CartResponse)
async def get_cart_endpoint(request: Request, db: AsyncSession = Depends(get_db)):
    cart = await get_cart(db, request)
    return await _build_cart_response(db, cart)


@router.post("/items", response_model=CartResponse)
async def add_item(item: CartItemCreate, request: Request, db: AsyncSession = Depends(get_db)):
    cart = await get_cart(db, request)

    # Check variant exists and is active
    pv_result = await db.execute(select(ProductVariant).where(ProductVariant.id == item.product_variant_id))
    pv = pv_result.scalar_one_or_none()
    if not pv or not pv.is_active:
        raise HTTPException(status_code=404, detail="Product variant not found")

    if item.quantity < 1:
        raise HTTPException(status_code=400, detail="Quantity must be at least 1")

    # Check or update existing item
    existing = await db.execute(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_variant_id == item.product_variant_id)
    )
    existing_item = existing.scalar_one_or_none()

    if existing_item:
        existing_item.quantity += item.quantity
    else:
        new_item = CartItem(
            id=str(uuid.uuid4()),
            cart_id=cart.id,
            product_variant_id=item.product_variant_id,
            quantity=item.quantity,
        )
        db.add(new_item)

    await db.commit()
    return await _build_cart_response(db, cart)


@router.put("/items/{item_id}", response_model=CartResponse)
async def update_item(
    item_id: str, quantity: int, request: Request, db: AsyncSession = Depends(get_db)
):
    cart = await get_cart(db, request)
    if quantity < 0:
        raise HTTPException(status_code=400, detail="Quantity cannot be negative")

    result = await db.execute(
        select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    cart_item = result.scalar_one_or_none()
    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if quantity == 0:
        await db.delete(cart_item)
    else:
        cart_item.quantity = quantity
    await db.commit()

    # Return updated cart (reuse logic)
    return await _build_cart_response(db, cart)


@router.delete("/items/{item_id}", response_model=CartResponse)
async def remove_item(item_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    cart = await get_cart(db, request)
    result = await db.execute(
        select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    cart_item = result.scalar_one_or_none()
    if not cart_item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    await db.delete(cart_item)
    await db.commit()
    return await _build_cart_response(db, cart)


@router.delete("", response_model=CartResponse)
async def clear_cart(request: Request, db: AsyncSession = Depends(get_db)):
    cart = await get_cart(db, request)
    await db.execute(CartItem.__table__.delete().where(CartItem.cart_id == cart.id))
    await db.commit()
    return await _build_cart_response(db, cart)
