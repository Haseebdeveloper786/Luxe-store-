"""Newsletter subscription router"""
import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import async_session_maker
from models import NewsletterSubscriber
from schemas import MessageResponse

router = APIRouter(tags=["newsletter"])


async def get_db():
    async with async_session_maker() as db:
        yield db


@router.post("/subscribe")
async def subscribe(body: dict, db: AsyncSession = Depends(get_db)):
    email = body.get("email", "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")

    existing = await db.execute(select(NewsletterSubscriber).where(NewsletterSubscriber.email == email))
    if existing.scalar_one_or_none():
        return {"message": "Already subscribed"}

    sub = NewsletterSubscriber(id=str(uuid.uuid4()), email=email)
    db.add(sub)
    await db.commit()
    return {"message": "Successfully subscribed!"}
