import os
from typing import List
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_INSECURE_SECRET = "dev-only-insecure-secret-change-before-production"


class Settings(BaseSettings):
    PROJECT_NAME: str = "JobFit AI"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = _DEV_INSECURE_SECRET
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024  # 5 MB upload cap
    MAX_TEXT_LENGTH: int = 150_000
    RATE_LIMIT_ENABLED: bool = True
    AUTH_RATE_LIMIT_PER_MIN: int = 30
    PUBLIC_ATS_RATE_LIMIT_PER_MIN: int = 40
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

    @model_validator(mode="after")
    def validate_production_secret(self) -> "Settings":
        if self.ENVIRONMENT.strip().lower() == "production":
            weak_values = {_DEV_INSECURE_SECRET, "super-secret-jwt-key-jobfit-ai-2026", "replace-with-openssl-rand-hex-32"}
            if not self.SECRET_KEY or self.SECRET_KEY in weak_values or len(self.SECRET_KEY) < 32:
                raise ValueError("Production requires a unique SECRET_KEY of at least 32 characters.")
        return self

    # Database
    DATABASE_URL: str = "sqlite:///./jobfit.db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # File Storage
    UPLOAD_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")

    # LLM Settings (OpenAI / AI Pipe / Compatible)
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = "https://api.openai.com/v1"
    LLM_MODEL: str = "gpt-4o-mini"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
