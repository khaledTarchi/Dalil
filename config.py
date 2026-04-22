"""
config.py — Application configuration for Dalil PWA.
Centralises all settings to allow easy promotion from
prototype → production without code surgery.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# ---------------------------------------------------------------------------
# Base directory (repository root)
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent


class Config:
    """Shared configuration used across all environments."""

    # ---- Security ----------------------------------------------------------
    SECRET_KEY = os.environ.get("SECRET_KEY", "dalil-dev-secret-change-in-prod-2024")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"

    # ---- Database ----------------------------------------------------------
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        f"sqlite:///{BASE_DIR / 'dalil.db'}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ---- AI ----------------------------------------------------------------
    # API Key is now safely loaded from the .env file or environment variables
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY")

    # ---- PWA ---------------------------------------------------------------
    APP_NAME = "Dalil"
    APP_SHORT_NAME = "Dalil"


class DevelopmentConfig(Config):
    DEBUG = True
    TESTING = False


class ProductionConfig(Config):
    DEBUG = False
    TESTING = False
    SESSION_COOKIE_SECURE = True


# Active configuration – override with ENV=production in production
config_map = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
}

ActiveConfig = config_map.get(os.environ.get("ENV", "development"), DevelopmentConfig)
