"""Public + admin banner/router endpoints"""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from jose import jwt

from database import async_session_maker
from models import HeroBanner
from schemas import MessageResponse
from config import settings

router = APIRouter(tags=["banners"])


async def get_db():
    async with async_session_maker() as db:
        yield db


async def _get_admin_user(request: Request, db: AsyncSession):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        # verify admin role
        from sqlalchemy import select as sa_select
        from models import Profile
        profile_result = await db.execute(sa_select(Profile).where(Profile.user_id == user_id))
        profile = profile_result.scalar_one_or_none()
        if not profile or profile.role != 'admin':
            raise HTTPException(status_code=403, detail="Admin access required")
        return profile
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")


# ─── Public ────────────────────────────────────────────────
@router.get("/public")
async def get_public_banners(db: AsyncSession = Depends(get_db)):
    """Return active banners sorted by sort_order — no auth required."""
    result = await db.execute(
        select(HeroBanner)
        .where(HeroBanner.is_active == True)
        .order_by(HeroBanner.sort_order)
    )
    banners = result.scalars().all()
    return [{
        "id": b.id, "title": b.title, "subtitle": b.subtitle,
        "description": b.description, "cta_text": b.cta_text,
        "cta_link": b.cta_link, "secondary_cta_text": b.secondary_cta_text,
        "secondary_cta_link": b.secondary_cta_link,
        "image_url": b.image_url, "mobile_image_url": b.mobile_image_url,
        "is_active": b.is_active, "sort_order": b.sort_order,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    } for b in banners]


# ─── Admin ─────────────────────────────────────────────────
@router.get("/admin")
async def admin_list_banners(request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).order_by(HeroBanner.sort_order))
    banners = result.scalars().all()
    return [{
        "id": b.id, "title": b.title, "subtitle": b.subtitle,
        "description": b.description, "cta_text": b.cta_text,
        "cta_link": b.cta_link, "secondary_cta_text": b.secondary_cta_text,
        "secondary_cta_link": b.secondary_cta_link,
        "image_url": b.image_url, "mobile_image_url": b.mobile_image_url,
        "is_active": b.is_active, "sort_order": b.sort_order,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    } for b in banners]


@router.post("/admin", response_model=MessageResponse)
async def admin_create_banner(body: dict, request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    banner = HeroBanner(
        id=str(uuid.uuid4()),
        title=body.get("title", ""),
        subtitle=body.get("subtitle"),
        description=body.get("description"),
        cta_text=body.get("cta_text", "Shop Now"),
        cta_link=body.get("cta_link", "/shop"),
        secondary_cta_text=body.get("secondary_cta_text"),
        secondary_cta_link=body.get("secondary_cta_link"),
        image_url=body.get("image_url", ""),
        mobile_image_url=body.get("mobile_image_url"),
        is_active=body.get("is_active", True),
        sort_order=body.get("sort_order", 0),
    )
    db.add(banner)
    await db.commit()
    return MessageResponse(message="Banner created")


@router.put("/admin/{banner_id}", response_model=MessageResponse)
async def admin_update_banner(banner_id: str, body: dict, request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).where(HeroBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    for key in ("title", "subtitle", "description", "cta_text", "cta_link",
                "secondary_cta_text", "secondary_cta_link", "image_url",
                "mobile_image_url", "is_active", "sort_order"):
        if key in body:
            setattr(banner, key, body[key])
    banner.updated_at = datetime.utcnow()
    await db.commit()
    return MessageResponse(message="Banner updated")


@router.delete("/admin/{banner_id}", response_model=MessageResponse)
async def admin_delete_banner(banner_id: str, request: Request, db: AsyncSession = Depends(get_db)):
    await _get_admin_user(request, db)
    result = await db.execute(select(HeroBanner).where(HeroBanner.id == banner_id))
    banner = result.scalar_one_or_none()
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found")
    await db.delete(banner)
    await db.commit()
    return MessageResponse(message="Banner deleted")
