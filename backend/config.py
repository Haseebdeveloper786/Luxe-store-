"""Application configuration using pydantic-settings"""
import os
from pathlib import Path
from pydantic_settings import BaseSettings
from typing import List

BACKEND_DIR = Path(__file__).resolve().parent


def _default_database_url() -> str:
    """SQLite default resolved relative to the backend dir, not the CWD,
    so the app behaves the same no matter where it is launched from."""
    return f"sqlite+aiosqlite:///{BACKEND_DIR / 'luxe.db'}"


class Settings(BaseSettings):
    # Database — defaults to a project-local SQLite file; override via .env
    # (e.g. postgresql://user:pass@host:5432/luxe for production).
    database_url: str = _default_database_url()

    # JWT
    secret_key: str = "super-secret-key-change-in-production-atleast-32chars"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080

    # CORS — comma-separated list of allowed origins. Set the real frontend
    # URL(s) here for production.
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # Google OAuth (optional — used to verify "Continue with Google" sign-in)
    google_client_id: str = ""

    # Email (optional)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    from_email: str = "noreply@luxe.pk"

    # Upload
    upload_dir: str = "uploads"
    max_file_size_mb: int = 5

    @property
    def uploads_path(self) -> str:
        return self.upload_dir if self.upload_dir else "uploads"

    @property
    def cors_origin_list(self) -> List[str]:
        """Parsed CORS origins (empty string entries dropped)."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
