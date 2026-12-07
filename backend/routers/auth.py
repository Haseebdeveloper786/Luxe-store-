"""Authentication router - register, login, forgot password, profile"""
import uuid
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
import re
from typing import Optional
from sqlalchemy import select
from passlib.context import CryptContext
from jose import jwt
import httpx

from database import async_session_maker
from models import User, Profile
from schemas import (
    RegisterRequest, LoginRequest, GoogleAuthRequest, TokenResponse,
    ForgotPasswordRequest, ChangePasswordRequest, MessageResponse
)
from config import settings

router = APIRouter(tags=["auth"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=settings.access_token_expire_minutes)
    to_encode["exp"] = expire
    return jwt.encode(to_encode, settings.secret_key, algorithm=settings.algorithm)


async def get_db():
    async with async_session_maker() as db:
        yield db


def normalize_phone(phone: Optional[str]) -> Optional[str]:
    """Strip non-digits for phone matching/comparison."""
    if not phone:
        return None
    digits = re.sub(r"\D", "", phone)
    return digits or None


@router.post("/register", response_model=TokenResponse)
async def register(request: RegisterRequest, db: AsyncSession = Depends(get_db)):
    # Check if user already exists
    existing = await db.execute(select(User).where(User.email == request.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    # If phone was provided, reject it when another account already uses it
    phone_digits = normalize_phone(request.phone)
    if phone_digits:
        phone_profiles = await db.execute(select(Profile).where(Profile.phone == request.phone))
        if phone_profiles.scalars().first():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Phone number already registered")

    # Create user
    user_id = str(uuid.uuid4())
    hashed_pw = pwd_context.hash(request.password)
    user = User(id=user_id, email=request.email, hashed_password=hashed_pw)
    db.add(user)

    # Create profile
    profile = Profile(
        id=str(uuid.uuid4()),
        user_id=user_id,
        first_name=request.first_name,
        last_name=request.last_name,
        phone=phone_digits,
        role='customer',
        is_active=True
    )
    db.add(profile)
    await db.commit()
    await db.refresh(user)

    token = create_access_token({"sub": user_id, "role": "customer"})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Login with email+password or phone+password."""
    user = None

    # Login by email
    if request.email:
        result = await db.execute(select(User).where(User.email == request.email))
        user = result.scalar_one_or_none()

    # Login by phone (matched against the normalized phone in profiles)
    if not user and request.phone:
        phone_digits = normalize_phone(request.phone)
        if phone_digits:
            profile_result = await db.execute(select(Profile).where(Profile.phone == phone_digits))
            profile = profile_result.scalars().first()
            if profile:
                user_result = await db.execute(select(User).where(User.id == profile.user_id))
                user = user_result.scalar_one_or_none()

    if not user or not pwd_context.verify(request.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")

    profile_result = await db.execute(select(Profile).where(Profile.user_id == user.id))
    profile = profile_result.scalar_one_or_none()
    if not profile or not profile.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    token = create_access_token({"sub": user.id, "role": profile.role})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/google", response_model=TokenResponse)
async def google_login(request: GoogleAuthRequest, db: AsyncSession = Depends(get_db)):
    """Sign in / sign up with a Google ID token (from Google Identity Services).

    The token is verified against Google's tokeninfo endpoint (no client secret
    needed — verification is public-key based). Note: for this to work in a real
    deployment, GOOGLE_CLIENT_ID must be set in backend/.env to the Google
    OAuth Client ID used by the frontend.
    """
    if not settings.google_client_id:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Google sign-in is not configured. Set GOOGLE_CLIENT_ID in backend/.env."
        )

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": request.id_token},
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid Google token")
            info = resp.json()
    except httpx.HTTPError:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Could not verify Google token")

    if info.get("email_verified") not in (True, "true"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Google email is not verified")
    if info.get("aud") != settings.google_client_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token issued for a different client")

    email = info["email"].lower()
    name_parts = (info.get("name") or "").split(" ", 1)
    first_name = name_parts[0] if name_parts else "User"
    last_name = name_parts[1] if len(name_parts) > 1 else ""

    # Look up existing user by email
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        # Auto sign-up: create user + profile, no password required for OAuth
        user_id = str(uuid.uuid4())
        user = User(id=user_id, email=email, hashed_password=pwd_context.hash(uuid.uuid4().hex))
        db.add(user)
        profile = Profile(
            id=str(uuid.uuid4()),
            user_id=user_id,
            first_name=first_name,
            last_name=last_name,
            role='customer',
            is_active=True,
        )
        db.add(profile)
        await db.commit()
    else:
        profile_result = await db.execute(select(Profile).where(Profile.user_id == user.id))
        profile = profile_result.scalar_one_or_none()
        if not profile or not profile.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    token = create_access_token({"sub": user.id, "role": profile.role})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me")
async def get_me(request: Request, db: AsyncSession = Depends(get_db)):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token = auth_header.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
        user_id: str = payload.get("sub")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    profile_result = await db.execute(select(Profile).where(Profile.user_id == user.id))
    profile = profile_result.scalar_one_or_none()

    return {
        "id": user.id,
        "email": user.email,
        "first_name": profile.first_name if profile else "",
        "last_name": profile.last_name if profile else "",
        "phone": profile.phone if profile else None,
        "role": profile.role if profile else "customer"
    }


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(request: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == request.email))
    user = result.scalar_one_or_none()
    if not user:
        # Return success anyway to prevent email enumeration
        return MessageResponse(message="If the email exists, a reset link has been sent")

    # In production, send an actual email with a token-based reset flow
    reset_token = create_access_token({"sub": user.id, "type": "password_reset"})
    # For now, log it (in real app, send via email)
    print(f"[PASSWORD_RESET] Reset token for {request.email}: {reset_token}")
    return MessageResponse(message="If the email exists, a reset link has been sent")


@router.post("/change-password")
async def change_password(request: ChangePasswordRequest, db: AsyncSession = Depends(get_db)):
    try:
        payload = jwt.decode(request.token, settings.secret_key, algorithms=[settings.algorithm])
        if payload.get("type") != "password_reset":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid token type")
        user_id = payload.get("sub")
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired token")

    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    user.hashed_password = pwd_context.hash(request.new_password)
    await db.commit()
    return MessageResponse(message="Password updated successfully")
