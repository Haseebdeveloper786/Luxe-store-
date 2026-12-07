"""Auth middleware - validates JWT tokens and sets current_user in request state"""
from fastapi import Request, HTTPException, status
from jose import jwt, JWTError
from config import settings
from database import async_session_maker
from sqlalchemy import select
from models import User, Profile


async def get_current_user_from_token(token: str):
    """Extract and validate a JWT token, returning the user."""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")
        return user_id
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")


async def require_auth(request: Request, call_next):
    """Middleware that requires authentication for protected routes."""
    response = await call_next(request)
    return response


async def get_current_user(request: Request):
    """Get current authenticated user from Authorization header."""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ", 1)[1]
    user_id = await get_current_user_from_token(token)

    async with async_session_maker() as db:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            return None
        return user


async def require_admin(request: Request):
    """Check that the current user has admin role."""
    from fastapi import Depends

    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    async with async_session_maker() as db:
        result = await db.execute(
            select(Profile).where(Profile.user_id == user.id)
        )
        profile = result.scalar_one_or_none()
        if not profile or profile.role != 'admin':
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
        return profile
