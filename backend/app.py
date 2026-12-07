"""LUXE - Premium Fashion E-Commerce Backend API"""
import sys
from pathlib import Path

# Add backend dir to path
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from config import settings
from database import engine, Base, async_session_maker
from routers import auth, products, categories, cart, orders, admin, reviews, coupons, wishlist, banners, newsletter
# Middleware auth handled per-route in each router

# Create all tables on startup (async-compatible)
import asyncio

async def _create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

try:
    asyncio.run(_create_tables())
except Exception:
    pass  # tables may already exist

app = FastAPI(
    title="LUXE API",
    description="Premium Fashion E-Commerce Platform",
    version="1.0.0",
)

# CORS — origins from settings.cors_origins (.env / env var CORS_ORIGINS).
# Add your production frontend URL(s) to the .env, comma-separated.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth middleware for protected routes


# Uploads
uploads_dir = Path(__file__).parent / "uploads"
uploads_dir.mkdir(exist_ok=True)
if settings.upload_dir:
    app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(categories.router, prefix="/api/categories", tags=["categories"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(cart.router, prefix="/api/cart", tags=["cart"])
app.include_router(orders.router, prefix="/api/orders", tags=["orders"])
app.include_router(reviews.router, prefix="/api/reviews", tags=["reviews"])
app.include_router(coupons.router, prefix="/api/coupons", tags=["coupons"])
app.include_router(wishlist.router, prefix="/api/wishlist", tags=["wishlist"])
app.include_router(banners.router, prefix="/api/banners", tags=["banners"])
app.include_router(newsletter.router, prefix="/api/newsletter", tags=["newsletter"])
app.include_router(admin.router, prefix="/api/admin", tags=["admin"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "luxe-backend"}


@app.get("/")
async def root():
    return {"message": "Welcome to LUXE API", "docs": "/docs"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
