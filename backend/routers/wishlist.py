"""Wishlist router - user wishlists"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt

from database import async_session_maker
from models import Wishlist, WishlistItem, ProductVariant, Product, ProductImage, User, Profile
from schemas import MessageResponse
from config import settings

router = APIRouter(tags=["wishlist"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def _get_user_id(request: Request, db: AsyncSession) -> str:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


@router.post("/add")
async def add_to_wishlist(body: dict, request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await _get_user_id(request, db)

    product_variant_id = body.get("product_variant_id")
    if not product_variant_id:
        raise HTTPException(status_code=400, detail="product_variant_id is required")

    variant_result = await db.execute(select(ProductVariant).where(ProductVariant.id == product_variant_id))
    variant = variant_result.scalar_one_or_none()
    if not variant or not variant.is_active:
        raise HTTPException(status_code=404, detail="Product not found or inactive")

    # Get or create wishlist for user
    result = await db.execute(select(Wishlist).where(Wishlist.user_id == user_id))
    wishlist = result.scalar_one_or_none()
    if not wishlist:
        wishlist = Wishlist(id=str(uuid.uuid4()), user_id=user_id)
        db.add(wishlist)
        await db.flush()

    # Check already exists
    existing = await db.execute(
        select(WishlistItem.id).where(
            WishlistItem.wishlist_id == wishlist.id,
            WishlistItem.product_variant_id == product_variant_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already in wishlist")

    item = WishlistItem(
        id=str(uuid.uuid4()),
        wishlist_id=wishlist.id,
        product_id=variant.product_id,
        product_variant_id=product_variant_id,
    )
    db.add(item)
    await db.commit()
    return {"message": "Added to wishlist", "id": item.id}


@router.delete("/{item_id}")
async def remove_from_wishlist(item_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await _get_user_id(request, db)

    result = await db.execute(
        select(WishlistItem).join(Wishlist).where(
            WishlistItem.id == item_id, Wishlist.user_id == user_id
        )
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    await db.delete(item)
    await db.commit()
    return MessageResponse(message="Removed from wishlist")


@router.get("")
async def list_wishlist(request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await _get_user_id(request, db)

    result = await db.execute(
        select(WishlistItem, Product, ProductVariant)
        .join(Product, Product.id == WishlistItem.product_id)
        .join(ProductVariant, ProductVariant.id == WishlistItem.product_variant_id)
        .join(Wishlist, Wishlist.id == WishlistItem.wishlist_id)
        .where(Wishlist.user_id == user_id)
    )
    rows = result.fetchall()

    # Bulk-load images for all products in one query (async-safe; avoids lazy-load of prod.images)
    product_ids = list({prod.id for _, prod, _ in rows})
    images: dict[str, str] = {}
    if product_ids:
        img_result = await db.execute(
            select(ProductImage)
            .where(ProductImage.product_id.in_(product_ids))
            .order_by(ProductImage.sort_order)
        )
        for img in img_result.scalars().all():
            existing = images.get(img.product_id)
            if img.is_primary or existing is None:
                images[img.product_id] = img.url

    items = []
    for wi, prod, pv in rows:
        primary_img = images.get(prod.id)
        items.append({
            "id": wi.id,
            "product_variant_id": wi.product_variant_id,
            "product": {
                "id": prod.id,
                "name": prod.name,
                "slug": prod.slug,
                "price": pv.price,
                "color": pv.color,
                "size": pv.size,
                "images": [{"url": primary_img, "is_primary": True}] if primary_img else [],
            },
            "added_at": wi.created_at.isoformat() if wi.created_at else None,
        })
    return items
