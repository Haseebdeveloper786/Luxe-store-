"""Coupons router"""
import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List, Optional

from database import async_session_maker
from models import Coupon
from schemas import CouponCreate, CouponValidateRequest, CouponValidateResponse, MessageResponse

router = APIRouter(tags=["coupons"])


async def get_db():
    async with async_session_maker() as db:
        yield db


@router.get("")
async def list_coupons(limit: int = Query(50, le=200), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Coupon).where(Coupon.expires_at >= datetime.utcnow()).order_by(desc(Coupon.created_at)).limit(limit)
    )
    coupons = result.scalars().all()
    return [{"id": c.id, "code": c.code, "discount_percentage": c.discount_percentage,
             "min_purchase": c.min_purchase, "expires_at": c.expires_at.isoformat() if c.expires_at else None,
             "usage_limit": c.usage_limit, "used_count": c.used_count, "is_active": c.is_active}
            for c in coupons]


@router.post("/validate", response_model=CouponValidateResponse)
async def validate_coupon(req: CouponValidateRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Coupon).where(Coupon.code == req.code.upper(), Coupon.is_active == True)
    )
    coupon = result.scalar_one_or_none()

    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code")
    if coupon.expires_at and coupon.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Coupon has expired")
    if coupon.min_purchase and req.subtotal < coupon.min_purchase:
        raise HTTPException(status_code=400, detail=f"Minimum purchase of PKR {coupon.min_purchase} required")
    if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")

    discount_amount = req.subtotal * (coupon.discount_percentage / 100)
    return CouponValidateResponse(
        valid=True, code=coupon.code, discount_percentage=coupon.discount_percentage,
        discount_amount=round(discount_amount, 2), new_total=round(req.subtotal - discount_amount, 2)
    )


@router.post("")
async def create_coupon(coupon: CouponCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Coupon).where(Coupon.code == coupon.code.upper()))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Coupon code already exists")

    expires_at = None
    if coupon.days_until_expiry:
        expires_at = datetime.utcnow() + timedelta(days=coupon.days_until_expiry)

    new_coupon = Coupon(
        id=str(uuid.uuid4()),
        code=coupon.code.upper(),
        discount_percentage=coupon.discount_percentage,
        min_purchase=coupon.min_purchase,
        expires_at=expires_at,
        usage_limit=coupon.usage_limit,
        is_active=True,
    )
    db.add(new_coupon)
    await db.commit()
    await db.refresh(new_coupon)
    return {"message": "Coupon created", "id": new_coupon.id, "code": new_coupon.code}
