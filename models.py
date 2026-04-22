"""
models.py — SQLAlchemy ORM models for Dalil PWA.

Entities:
  - User        : platform user with freemium flag
  - Wilaya      : Algerian province (48 total)
  - Service     : tourism service attached to a wilaya
"""

from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()


# ---------------------------------------------------------------------------
# User model
# ---------------------------------------------------------------------------
class User(UserMixin, db.Model):
    """
    Registered platform user.
    is_premium controls access to freemium-gated content.
    """
    __tablename__ = "users"

    id             = db.Column(db.Integer, primary_key=True)
    email          = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash  = db.Column(db.String(512), nullable=False)
    is_premium     = db.Column(db.Boolean, default=False, nullable=False)
    created_at     = db.Column(db.DateTime, default=datetime.utcnow)

    # ---- helpers -----------------------------------------------------------
    def set_password(self, raw_password: str) -> None:
        """Hash and store a plain-text password."""
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        """Verify a plain-text password against the stored hash."""
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        """Serialise for JSON API responses (no sensitive fields)."""
        return {
            "id":         self.id,
            "email":      self.email,
            "is_premium": self.is_premium,
        }

    def __repr__(self):
        return f"<User id={self.id} email={self.email!r} premium={self.is_premium}>"


# ---------------------------------------------------------------------------
# Wilaya (Province) model
# ---------------------------------------------------------------------------
class Wilaya(db.Model):
    """
    One of Algeria's 58 provinces.
    cover_image_url points to a high-quality Unsplash image.
    """
    __tablename__ = "wilayas"

    id              = db.Column(db.Integer, primary_key=True)
    name            = db.Column(db.String(120), nullable=False, unique=True)
    description     = db.Column(db.Text, nullable=True)
    cover_image_url = db.Column(db.String(512), nullable=True)

    # Relationship – one wilaya has many services
    services = db.relationship("Service", backref="wilaya", lazy="dynamic",
                               cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id":              self.id,
            "name":            self.name,
            "description":     self.description,
            "cover_image_url": self.cover_image_url,
        }

    def __repr__(self):
        return f"<Wilaya id={self.id} name={self.name!r}>"


# ---------------------------------------------------------------------------
# Service model
# ---------------------------------------------------------------------------
class Service(db.Model):
    """
    A tourism service (hotel, guide, agency, transport) within a wilaya.
    phone_number is masked by the API layer for non-premium users.
    """
    __tablename__ = "services"

    # Allowed category values — enforced at application layer
    CATEGORIES = ("hotel", "guide", "agency", "transport")

    id               = db.Column(db.Integer, primary_key=True)
    wilaya_id        = db.Column(db.Integer, db.ForeignKey("wilayas.id"), nullable=False, index=True)
    name             = db.Column(db.String(200), nullable=False)
    category         = db.Column(db.String(50), nullable=False)   # hotel|guide|agency|transport
    description      = db.Column(db.Text, nullable=True)
    phone_number     = db.Column(db.String(30), nullable=True)
    address          = db.Column(db.String(300), nullable=True)
    price_range      = db.Column(db.String(60), nullable=True)    # e.g. "2 500 – 8 000 DZD / night"
    image_url        = db.Column(db.String(512), nullable=True)
    is_premium_only  = db.Column(db.Boolean, default=False, nullable=False)
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self, reveal_phone: bool = False) -> dict:
        """
        Serialise for JSON API responses.

        Parameters
        ----------
        reveal_phone : bool
            When True the real phone number is included.
            When False (default / non-premium) the number is masked and
            ``requires_subscription`` is set to True.
        """
        base = {
            "id":           self.id,
            "wilaya_id":    self.wilaya_id,
            "name":         self.name,
            "category":     self.category,
            "description":  self.description,
            "address":      self.address,
            "price_range":  self.price_range,
            "image_url":    self.image_url,
        }
        if reveal_phone:
            base["phone_number"]          = self.phone_number
            base["requires_subscription"] = False
        else:
            base["phone_number"]          = None   # masked
            base["requires_subscription"] = True
        return base

    def __repr__(self):
        return f"<Service id={self.id} name={self.name!r} cat={self.category}>"
