"""Products router - listing, filtering, single product detail"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, desc, func, distinct
from typing import Optional, List

from database import async_session_maker
from models import Product, Category, ProductImage, ProductVariant
from schemas import ProductCreate, ProductUpdate

router = APIRouter(tags=["products"])


async def get_db():
    async with async_session_maker() as db:
        yield db


def product_to_dict(p) -> dict:
    return {
        "id": p.id,
        "category_id": p.category_id,
        "name": p.name,
        "slug": p.slug,
        "description": p.description,
        "short_description": p.short_description,
        "is_featured": p.is_featured,
        "is_new_arrival": p.is_new_arrival,
        "is_bestseller": p.is_bestseller,
        "is_on_sale": p.is_on_sale,
        "is_active": p.is_active,
        "tags": p.tags or [],
        "fabric": p.fabric,
        "care_instructions": p.care_instructions,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


@router.get("")
async def list_products(
    category: Optional[str] = Query(None),
    sort: str = Query("newest"),
    search: Optional[str] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    colors: Optional[List[str]] = Query([]),
    sizes: Optional[List[str]] = Query([]),
    page: int = Query(1, ge=1),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    # One row per active product (aggregated), joining categories and variants
    product_rows = (
        select(
            Product.id,
            Product.name.label("name"),
            Product.created_at.label("created_at"),
            Product.is_featured.label("is_featured"),
            func.min(ProductVariant.price).label("min_price"),
            func.max(ProductVariant.price).label("max_price"),
        )
        .join(Category, Category.id == Product.category_id)
        .join(ProductVariant, ProductVariant.product_id == Product.id)
        .where(Product.is_active == True)
        .group_by(Product.id, Product.name, Product.created_at, Product.is_featured)
    )

    filters = []
    if category:
        # Resolve the requested slug plus all of its descendants so a parent
        # category (e.g. /men) still shows products filed under its subcategories.
        all_cats = (await db.execute(select(Category.id, Category.slug, Category.parent_id))).all()
        by_id = {r[0]: {"slug": r[1], "parent_id": r[2]} for r in all_cats}
        root_ids = [cid for cid, meta in by_id.items() if meta["slug"] == category]
        if root_ids:
            matched = set(root_ids)
            changed = True
            while changed:  # walk down any depth
                changed = False
                for cid, meta in by_id.items():
                    if meta["parent_id"] in matched and cid not in matched:
                        matched.add(cid)
                        changed = True
            filters.append(Category.id.in_(matched))
        else:
            filters.append(Category.slug == category)
    if search:
        filters.append(or_(
            Product.name.ilike(f"%{search}%"),
            Product.slug.ilike(f"%{search}%")
        ))
    if min_price is not None:
        filters.append(ProductVariant.price >= min_price)
    if max_price is not None:
        filters.append(ProductVariant.price <= max_price)
    if colors:
        filters.append(ProductVariant.color.in_(colors))
    if sizes:
        filters.append(ProductVariant.size.in_(sizes))

    if filters:
        product_rows = product_rows.where(*filters)

    rows_sq = product_rows.subquery()

    # Order columns on the per-product subquery
    order_col = {
        "newest": rows_sq.c.created_at.desc(),
        "price_asc": rows_sq.c.min_price.asc(),
        "price_desc": rows_sq.c.max_price.desc(),
        "featured": rows_sq.c.is_featured.desc(),
        "name_asc": rows_sq.c.name.asc(),
        "name_desc": rows_sq.c.name.desc(),
    }.get(sort, rows_sq.c.created_at.desc())

    # Count distinct active products matching filters
    total_result = await db.execute(select(func.count()).select_from(rows_sq))
    total = total_result.scalar_one()

    query = (
        select(rows_sq.c.id)
        .select_from(rows_sq)
        .order_by(order_col)
        .offset((page - 1) * limit)
        .limit(limit)
    )
    rows = await db.execute(query)

    # Fetch full products, preserving the requested order
    product_ids = [r[0] for r in rows.all()]
    if not product_ids:
        return {"data": [], "total": 0, "page": page, "limit": limit, "total_pages": 0}

    result = await db.execute(
        select(Product).where(Product.id.in_(product_ids))
    )
    products_by_id = {p.id: p for p in result.scalars().all()}
    products = [products_by_id[i] for i in product_ids if i in products_by_id]

    data = []
    for p in products:
        pd = product_to_dict(p)
        # Category
        cat_result = await db.execute(select(Category).where(Category.id == p.category_id))
        cat = cat_result.scalar_one_or_none()
        pd["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
        # Images
        img_result = await db.execute(
            select(ProductImage).where(ProductImage.product_id == p.id).order_by(ProductImage.sort_order)
        )
        pd["images"] = [{"id": i.id, "url": i.url, "is_primary": i.is_primary} for i in img_result.scalars().all()]
        # Variants (lowest price variant info)
        var_result = await db.execute(
            select(ProductVariant).where(ProductVariant.product_id == p.id).order_by(ProductVariant.price)
        )
        variants = var_result.scalars().all()
        pd["variants"] = [{
            "id": v.id, "sku": v.sku, "color": v.color, "size": v.size,
            "price": v.price, "compare_at_price": v.compare_at_price,
            "inventory_quantity": v.inventory_quantity, "is_active": v.is_active,
        } for v in variants]
        # Set low price for shop display
        pd["low_price"] = min(v.price for v in variants) if variants else 0
        pd["high_price"] = max(v.price for v in variants) if variants else 0
        data.append(pd)

    return {
        "data": data,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": max(1, (total + limit - 1) // limit)
    }


@router.get("/{slug}")
async def get_product(slug: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Product).where(Product.slug == slug, Product.is_active == True)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    pd = product_to_dict(product)

    cat_result = await db.execute(select(Category).where(Category.id == product.category_id))
    cat = cat_result.scalar_one_or_none()
    pd["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None

    img_result = await db.execute(
        select(ProductImage).where(ProductImage.product_id == product.id).order_by(ProductImage.sort_order)
    )
    pd["images"] = [{"id": i.id, "url": i.url, "alt_text": i.alt_text, "is_primary": i.is_primary} for i in img_result.scalars().all()]

    var_result = await db.execute(
        select(ProductVariant).where(ProductVariant.product_id == product.id).order_by(ProductVariant.price)
    )
    variants = var_result.scalars().all()
    pd["variants"] = [{
        "id": v.id, "sku": v.sku, "color": v.color, "size": v.size,
        "price": v.price, "compare_at_price": v.compare_at_price,
        "inventory_quantity": v.inventory_quantity, "is_active": v.is_active,
        "images": [],
    } for v in variants]
    pd["low_price"] = min(v.price for v in variants) if variants else 0
    pd["high_price"] = max(v.price for v in variants) if variants else 0

    return pd
