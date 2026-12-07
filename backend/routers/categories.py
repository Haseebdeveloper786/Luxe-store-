"""Categories router"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional

from database import async_session_maker
from models import Category, Product
from schemas import CategoryCreate, CategoryUpdate

router = APIRouter(tags=["categories"])


async def get_db():
    async with async_session_maker() as db:
        yield db


@router.get("")
async def list_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Category).where(Category.is_active == True).order_by(Category.sort_order)
    )
    cats = result.scalars().all()

    # Batch load product counts per category
    count_result = await db.execute(
        select(Product.category_id, func.count(Product.id))
        .where(Product.is_active == True)
        .group_by(Product.category_id)
    )
    counts = {row[0]: row[1] for row in count_result.fetchall()}

    def to_dict(c: Category, include_children: bool = False) -> dict:
        d = {
            "id": c.id, "name": c.name, "slug": c.slug, "description": c.description,
            "image_url": c.image_url, "parent_id": c.parent_id,
            "product_count": counts.get(c.id, 0)
        }
        if include_children:
            children = [to_dict(ch) for ch in cats if ch.parent_id == c.id]
            d["children"] = children
            # Aggregate descendant counts so the parent tile/label stays accurate
            d["product_count"] = d["product_count"] + sum(ch["product_count"] for ch in d["children"])
        return d

    # Top-level only, with nested children
    return [to_dict(c, include_children=True) for c in cats if c.parent_id is None]


@router.get("/{slug}")
async def get_category(slug: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).where(Category.slug == slug))
    cat = result.scalar_one_or_none()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    return cat
