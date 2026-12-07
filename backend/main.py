"""Deployment entry point.

Creates tables, seeds idempotent data (admin/categories/products/coupons/reviews),
then starts uvicorn. Used by Render / Docker so a fresh Postgres becomes a
fully-populated store on first boot. Re-running is safe: every seed step is
guarded against duplicates."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from database import init_db
from seed import seed
from seed_reviews import seed_reviews


async def _bootstrap():
    # 1. Tables
    await init_db()

    # 2. Seed (all guarded against duplicates)
    try:
        await seed()
    except Exception as e:
        print(f"[bootstrap] seed step skipped: {e}")

    try:
        await seed_reviews()
    except Exception as e:
        print(f"[bootstrap] seed_reviews step skipped: {e}")


def main():
    asyncio.run(_bootstrap())
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000)


if __name__ == "__main__":
    main()
