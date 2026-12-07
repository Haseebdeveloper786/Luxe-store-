"""Database connection setup"""
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from config import settings, BACKEND_DIR

# Determine database URL
db_url = settings.database_url

# Resolve a *relative* SQLite path against the backend dir so the DB file is
# found no matter where the process is launched from.
# e.g. "sqlite+aiosqlite:///./luxe.db"  ->  "<backend>/luxe.db"
# In-memory databases and absolute paths are left untouched.
if db_url.startswith("sqlite") and ":///" in db_url:
    from sqlalchemy.engine import URL as _URL
    _scheme, _db_path = db_url.split(":///", 1)
    _p = Path(_db_path)
    if _p.name != ":memory:" and not _p.is_absolute() and not _db_path.startswith("~"):
        # Build a proper, percent-encoded URL via SQLAlchemy (handles spaces
        # and Windows paths reliably) rather than concatenating strings.
        db_url = str(_URL.create(_scheme, database=str(BACKEND_DIR / _p)))

# Convert non-async drivers to their async equivalents for PostgreSQL
if db_url.startswith("postgresql://"):
    db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)
elif db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql+asyncpg://", 1)

engine = create_async_engine(db_url, echo=False, pool_pre_ping=True)
async_session_maker = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with async_session_maker() as session:
        try:
            yield session
        finally:
            await session.close()


async def init_db():
    """Create all tables."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
