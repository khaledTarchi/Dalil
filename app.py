"""
app.py — Flask application factory and RESTful API for Dalil PWA.

Endpoints:
  GET  /                          → Serve the PWA shell (index.html)
  GET  /api/wilayas               → List all provinces
  GET  /api/services/<wilaya_id>  → List services (freemium gate applied)
  POST /api/auth/register         → Create account
  POST /api/auth/login            → Authenticate and open session
  POST /api/auth/logout           → Destroy session
  GET  /api/auth/me               → Current user info
  POST /api/auth/subscribe        → Upgrade current user to premium
  POST /api/chat                  → AI Smart Guide (Groq)
"""

from flask import Flask, jsonify, request, session, send_from_directory
from flask_login import (
    LoginManager, login_user, logout_user,
    current_user, login_required
)
from flask_cors import CORS
import os

from config import ActiveConfig
from models import db, User, Wilaya, Service
from ai_service import get_ai_response


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------
def create_app(config=None):
    """Create and configure the Flask application."""

    # Resolve the project root so Flask can find templates/ and static/
    project_root = os.path.dirname(os.path.abspath(__file__))

    app = Flask(
        __name__,
        template_folder=os.path.join(project_root, "templates"),
        static_folder=os.path.join(project_root, "static"),
        static_url_path="/static",
    )

    # ---- Configuration -----------------------------------------------------
    app.config.from_object(config or ActiveConfig)

    # ---- Extensions --------------------------------------------------------
    db.init_app(app)
    CORS(app, supports_credentials=True)

    login_manager = LoginManager(app)
    login_manager.session_protection = "strong"

    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))

    # Ensure the SQLite database file and tables exist
    with app.app_context():
        db.create_all()
        # Auto-seed the database for Render (since the database isn't pushed to GitHub)
        if hasattr(app, '_is_seeding'):
            pass
        elif Wilaya.query.first() is None:
            app._is_seeding = True
            try:
                from seed_data import WILAYAS, SERVICES, USERS
                print("[run] Database is empty! Auto-seeding initial data...")
                for w in WILAYAS:
                    db.session.add(Wilaya(**w))
                for s in SERVICES:
                    db.session.add(Service(**s))
                for u in USERS:
                    user = User(email=u["email"], is_premium=u["is_premium"])
                    user.set_password(u["password"])
                    db.session.add(user)
                db.session.commit()
                print("[run] Auto-seeding complete.")
            except Exception as e:
                print(f"[run] Auto-seeding failed: {e}")
                db.session.rollback()
            finally:
                del app._is_seeding

    # ---- Register routes ---------------------------------------------------
    _register_routes(app)

    return app


# ---------------------------------------------------------------------------
# Route registration
# ---------------------------------------------------------------------------
def _register_routes(app: Flask):

    # -----------------------------------------------------------------------
    # PWA Shell
    # -----------------------------------------------------------------------
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def index(path):
        """Serve the single-page application shell."""
        # Serve manifest and service-worker from project root via static dir
        return send_from_directory(app.template_folder, "index.html")

    @app.route("/manifest.json")
    def manifest():
        return send_from_directory(
            os.path.dirname(app.template_folder), "manifest.json"
        )

    @app.route("/service-worker.js")
    def service_worker():
        return send_from_directory(
            os.path.join(os.path.dirname(app.template_folder), "static"),
            "service-worker.js"
        )

    # -----------------------------------------------------------------------
    # Wilayas
    # -----------------------------------------------------------------------
    @app.route("/api/wilayas", methods=["GET"])
    def get_wilayas():
        """Return all Algerian provinces as JSON."""
        wilayas = Wilaya.query.order_by(Wilaya.name).all()
        return jsonify([w.to_dict() for w in wilayas])

    # -----------------------------------------------------------------------
    # Services (with freemium gate)
    # -----------------------------------------------------------------------
    @app.route("/api/services/<int:wilaya_id>", methods=["GET"])
    def get_services(wilaya_id):
        """
        Return services for the given wilaya.

        Freemium logic:
          - Authenticated premium users  → full data (phone number revealed)
          - Guest / free users           → phone masked, requires_subscription=True
        """
        # Check whether this wilaya exists
        wilaya = Wilaya.query.get_or_404(wilaya_id)

        # Determine reveal level
        is_premium = current_user.is_authenticated and current_user.is_premium

        services = Service.query.filter_by(wilaya_id=wilaya_id).all()
        data = [s.to_dict(reveal_phone=is_premium) for s in services]

        return jsonify({
            "wilaya":     wilaya.to_dict(),
            "services":   data,
            "is_premium": is_premium,
        })

    # -----------------------------------------------------------------------
    # Authentication
    # -----------------------------------------------------------------------
    @app.route("/api/auth/register", methods=["POST"])
    def register():
        """Create a new free-tier user account."""
        payload = request.get_json(silent=True) or {}
        email    = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""

        if not email or not password:
            return jsonify({"error": "Email and password are required."}), 400

        if User.query.filter_by(email=email).first():
            return jsonify({"error": "An account with this email already exists."}), 409

        user = User(email=email)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        login_user(user, remember=True)

        return jsonify({"message": "Account created.", "user": user.to_dict()}), 201

    @app.route("/api/auth/login", methods=["POST"])
    def login():
        """Authenticate a user and open a session."""
        payload  = request.get_json(silent=True) or {}
        email    = (payload.get("email") or "").strip().lower()
        password = payload.get("password") or ""

        user = User.query.filter_by(email=email).first()
        if user is None or not user.check_password(password):
            return jsonify({"error": "Invalid email or password."}), 401

        login_user(user, remember=True)
        return jsonify({"message": "Logged in.", "user": user.to_dict()})

    @app.route("/api/auth/logout", methods=["POST"])
    def logout():
        """Destroy the current session."""
        logout_user()
        return jsonify({"message": "Logged out."})

    @app.route("/api/auth/me", methods=["GET"])
    def me():
        """Return the current authenticated user or guest status."""
        if current_user.is_authenticated:
            return jsonify({"authenticated": True, "user": current_user.to_dict()})
        return jsonify({"authenticated": False, "user": None})

    @app.route("/api/auth/subscribe", methods=["POST"])
    @login_required
    def subscribe():
        """
        Mock payment endpoint — upgrades the current user to premium.
        In production this would integrate a real payment gateway (e.g. CIB/Edahabia).
        """
        current_user.is_premium = True
        db.session.commit()
        return jsonify({"message": "Subscription activated.", "user": current_user.to_dict()})

    # -----------------------------------------------------------------------
    # AI Smart Guide
    # -----------------------------------------------------------------------
    @app.route("/api/chat", methods=["POST"])
    def chat():
        """
        Forward the user's message to the Groq AI with their location context.
        Body: { "message": str, "location": str }
        """
        payload  = request.get_json(silent=True) or {}
        message  = (payload.get("message") or "").strip()
        location = (payload.get("location") or "Algeria").strip()

        if not message:
            return jsonify({"error": "Message cannot be empty."}), 400

        try:
            reply = get_ai_response(message, location)
            return jsonify({"reply": reply})
        except RuntimeError as exc:
            if "GROQ_API_KEY is not configured" in str(exc):
                return jsonify({"error": "Developer Setup Required: Please add the GROQ_API_KEY to your Render Environment Variables!"}), 500
            app.logger.error("AI service error: %s", exc)
            return jsonify({"error": "The AI guide is temporarily unavailable. Please try again."}), 500
        except Exception as exc:
            app.logger.error("AI service error: %s", exc)
            return jsonify({"error": "The AI guide is temporarily unavailable. Please try again."}), 500

    # -----------------------------------------------------------------------
    # Error handlers
    # -----------------------------------------------------------------------
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(e):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"error": "An internal server error occurred."}), 500


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
# 1. تم استخراج تعريف التطبيق ليكون متاحاً لخادم Gunicorn على Render
application = create_app()

if __name__ == "__main__":
    # 2. الحصول على المنفذ بشكل ديناميكي من بيئة Render (أو 5000 محلياً)
    port = int(os.environ.get("PORT", 5000))
    print(f"\n  Dalil PWA running on port {port}\n")
    
    # 3. تشغيل التطبيق بـ debug=False لأغراض الأمان في الإنتاج
    application.run(debug=False, host="0.0.0.0", port=port)