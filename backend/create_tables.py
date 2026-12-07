"""Create all database tables."""
import asyncio
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))

from database import async_session_maker
from models import Base

async def main():
    async with async_session_maker() as db:
        from sqlalchemy import text
        await db.execute(text("SELECT 1"))
    print("Database connection OK")
    # Tables already exist; just verify
    async with async_session_maker() as db:
        result = await db.execute(text("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"))
        tables = [r[0] for r in result.fetchall()]
        print(f"Tables: {tables}")

if __name__ == "__main__":
    asyncio.run(main())
