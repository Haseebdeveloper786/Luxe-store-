"""Reviews router - product reviews"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from jose import jwt

from database import async_session_maker
from models import Review, User, Profile, Order, OrderItem, ProductVariant, Product
from schemas import ReviewCreate, ReviewOut, MessageResponse
from config import settings

router = APIRouter(tags=["reviews"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def _get_user_id_from_token(db: AsyncSession, request: Request) -> str | None:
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
async def submit_review(review: ReviewCreate, request: Request, db: AsyncSession = Depends(get_db)):
    user_id = await _get_user_id_from_token(db, request)
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    # Verify user purchased THIS specific product (not just any product)
    from models import ProductVariant as _PV
    order_item_result = await db.execute(
        select(OrderItem.id)
        .join(Order, Order.id == OrderItem.order_id)
        .join(_PV, _PV.id == OrderItem.product_variant_id)
        .join(Product, Product.id == _PV.product_id)
        .where(Order.user_id == user_id, Product.id == review.product_id)
        .limit(1)
    )
    if not order_item_result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="You can only review products you have purchased")

    existing = await db.execute(
        select(Review.id).where(Review.user_id == user_id, Review.product_id == review.product_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already reviewed this product")

    new_review = Review(
        id=str(uuid.uuid4()),
        product_id=review.product_id,
        user_id=user_id,
        rating=review.rating,
        title=review.title,
        comment=review.comment,
        is_verified_purchase=True,
        is_approved=True,
    )
    db.add(new_review)
    await db.commit()
    await db.refresh(new_review)
    return {"message": "Review submitted successfully"}


@router.get("/product/{product_id}")
async def list_reviews(product_id: str, page: int = Query(1, ge=1), limit: int = Query(20, le=50), db: AsyncSession = Depends(get_db)):
    # Accept either a UUID or a slug — resolve slug to product id
    prod_result = await db.execute(select(Product.id).where(Product.slug == product_id))
    resolved_product_id = prod_result.scalar_one_or_none()
    if resolved_product_id:
        product_id = resolved_product_id
    else:
        # Try treating it as a UUID directly
        try:
            uuid.UUID(product_id)
        except ValueError:
            raise HTTPException(status_code=404, detail="Product not found")

    total_result = await db.execute(
        select(func.count()).where(Review.product_id == product_id, Review.is_approved == True)
    )
    total = total_result.scalar_one()

    result = await db.execute(
        select(Review).where(Review.product_id == product_id, Review.is_approved == True)
        .order_by(Review.created_at.desc())
        .offset((page - 1) * limit).limit(limit)
    )
    reviews = result.scalars().all()

    avg_rating_result = await db.execute(
        select(func.avg(Review.rating)).where(Review.product_id == product_id, Review.is_approved == True)
    )
    avg_rating = round(avg_rating_result.scalar_one() or 0, 1)

    data = []
    for r in reviews:
        user_result = await db.execute(select(User).where(User.id == r.user_id))
        profile_result = await db.execute(select(Profile).where(Profile.user_id == r.user_id))
        user = user_result.scalar_one_or_none()
        profile = profile_result.scalar_one_or_none()
        data.append({
            "id": r.id,
            "rating": r.rating,
            "title": r.title,
            "comment": r.comment,
            "is_verified_purchase": r.is_verified_purchase,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "user_name": f"{profile.first_name} {profile.last_name}".strip() if profile else "Anonymous",
        })

    return {"data": data, "total": total, "average_rating": avg_rating, "page": page, "limit": limit}
