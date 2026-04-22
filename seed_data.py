"""
seed_data.py — Populate the Dalil database with realistic Algerian tourism data.

Run once:
    python seed_data.py

This script is idempotent — it clears and re-seeds on every run,
so it is safe to use during development restarts.
"""

from app import create_app
from models import db, User, Wilaya, Service

# ---------------------------------------------------------------------------
# Seed datasets
# ---------------------------------------------------------------------------

WILAYAS = [
    {
        "id": 1,
        "name": "Alger",
        "description": (
            "The vibrant capital of Algeria, where Ottoman kasbahs meet "
            "French colonial boulevards and a sweeping Mediterranean coastline."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1580834341580-8c17a3a630ca?w=800&q=80",
    },
    {
        "id": 2,
        "name": "Oran",
        "description": (
            "Algeria's second city — a cosmopolitan port famous for its "
            "Raï music, Spanish fortresses and lively café culture."
        ),
        "cover_image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/Oran_-_aerial_view.jpg/960px-Oran_-_aerial_view.jpg",
    },
    {
        "id": 3,
        "name": "Tamanrasset",
        "description": (
            "Gateway to the Saharan Hoggar massif — an alien landscape of "
            "volcanic peaks, vast ergs and Tuareg nomadic heritage."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800&q=80",
    },
    {
        "id": 4,
        "name": "Tlemcen",
        "description": (
            "The 'Pearl of the Maghreb' — a medieval city of Andalusian "
            "gardens, Zianid palaces and world-class Islamic architecture."
        ),
        "cover_image_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Grande_Mosqu%C3%A9e_de_Tlemcen.jpg/960px-Grande_Mosqu%C3%A9e_de_Tlemcen.jpg",
    },
    {
        "id": 5,
        "name": "Bejaia",
        "description": (
            "Kabylie's jewel: a dramatic coastline of turquoise coves, "
            "Gouraya National Park and rich Amazigh cultural traditions."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
    },
    {
        "id": 6,
        "name": "Ghardaia",
        "description": (
            "A UNESCO World Heritage pentapolis carved into the M'Zab "
            "valley — one of the world's finest examples of desert urbanism."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80",
    },
    {
        "id": 7,
        "name": "Annaba",
        "description": (
            "Ancient Hippo Regius — where Saint Augustine preached — now "
            "a university city with Edith Piaf beaches and Roman ruins."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=800&q=80",
    },
    {
        "id": 8,
        "name": "Constantine",
        "description": (
            "The 'City of Bridges' — perched on a dramatic gorge, linked "
            "by suspension bridges and steeped in Numidian royal history."
        ),
        "cover_image_url": "https://images.unsplash.com/photo-1548013146-72479768bada?w=800&q=80",
    },
]

SERVICES = [
    # --- Alger (wilaya_id=1) -----------------------------------------------
    {
        "wilaya_id": 1, "name": "El Aurassi Hotel", "category": "hotel",
        "description": "5-star hilltop hotel with panoramic views of the Bay of Algiers.",
        "phone_number": "+213 21 74 82 52",
        "address": "2 Boulevard Frantz Fanon, Alger",
        "price_range": "12 000 – 28 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 1, "name": "Kasbah Guided Walk", "category": "guide",
        "description": "Expert-led 3-hour walk through the UNESCO Kasbah d'Alger.",
        "phone_number": "+213 770 12 34 56",
        "address": "Place des Martyrs, Bab El Oued, Alger",
        "price_range": "800 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1488085061387-422e29b40080?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 1, "name": "Algiers City Transfers", "category": "transport",
        "description": "Air-conditioned private taxis & airport shuttles, available 24 / 7.",
        "phone_number": "+213 21 66 00 11",
        "address": "Aéroport Houari Boumédiène, Alger",
        "price_range": "1 500 – 5 000 DZD / trip",
        "image_url": "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 1, "name": "Al-Djazair Luxury Suites", "category": "hotel",
        "description": "Boutique hotel in the colonial heart of Alger, steps from MAMA.",
        "phone_number": "+213 21 23 45 67",
        "address": "Rue Larbi Ben M'Hidi, Alger Centre",
        "price_range": "18 000 – 45 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80",
        "is_premium_only": True,
    },
    # --- Oran (wilaya_id=2) ------------------------------------------------
    {
        "wilaya_id": 2, "name": "Le Méridien Oran", "category": "hotel",
        "description": "Waterfront 4-star hotel with rooftop pool and Bay of Oran views.",
        "phone_number": "+213 41 29 70 00",
        "address": "Place du 1er Novembre, Oran",
        "price_range": "9 000 – 20 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 2, "name": "Fort Santa Cruz Tours", "category": "agency",
        "description": "Half-day guided tours of the Ottoman and Spanish-era Santa Cruz fortress.",
        "phone_number": "+213 41 33 44 55",
        "address": "Djebel Murdjadjo, Oran",
        "price_range": "600 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1467803738586-46b7eb7b16a1?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 2, "name": "Oran Raï Night Tour", "category": "guide",
        "description": "Evening cultural tour through the music venues and heritage of Oran's Raï scene.",
        "phone_number": "+213 770 88 99 00",
        "address": "Rue du Dr Benzerdjeb, Oran",
        "price_range": "1 200 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&q=80",
        "is_premium_only": True,
    },
    # --- Tamanrasset (wilaya_id=3) -----------------------------------------
    {
        "wilaya_id": 3, "name": "Hoggar Desert Expeditions", "category": "agency",
        "description": "7-day 4x4 expeditions across the Hoggar massif with Tuareg guides.",
        "phone_number": "+213 29 34 12 78",
        "address": "Route de l'Assekrem, Tamanrasset",
        "price_range": "45 000 – 90 000 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 3, "name": "Tahat Guesthouse", "category": "hotel",
        "description": "Authentic desert lodge at 1 380 m offering stargazing terraces.",
        "phone_number": "+213 29 34 56 78",
        "address": "Centre ville, Tamanrasset",
        "price_range": "4 000 – 9 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 3, "name": "Sahara Camel Trek", "category": "guide",
        "description": "Sunrise camel rides through the Tassili dunes with a certified Tuareg guide.",
        "phone_number": "+213 661 22 33 44",
        "address": "Départ camp Tidikelt, Tamanrasset",
        "price_range": "3 500 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=600&q=80",
        "is_premium_only": True,
    },
    # --- Tlemcen (wilaya_id=4) ---------------------------------------------
    {
        "wilaya_id": 4, "name": "Mansourah Palace Hotel", "category": "hotel",
        "description": "Heritage riad converted to a boutique hotel inside Tlemcen's ancient walls.",
        "phone_number": "+213 43 20 11 22",
        "address": "Rue Khaldi Abdelkader, Tlemcen",
        "price_range": "7 500 – 16 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 4, "name": "Grande Mosquée Tlemcen Tour", "category": "guide",
        "description": "Architectural tour of the 12th-century Almoravid Grand Mosque and minaret.",
        "phone_number": "+213 43 27 88 99",
        "address": "Place Emir Abd El Kader, Tlemcen",
        "price_range": "500 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1564769662533-4f00a87b4056?w=600&q=80",
        "is_premium_only": False,
    },
    # --- Bejaia (wilaya_id=5) ----------------------------------------------
    {
        "wilaya_id": 5, "name": "Club Les Hammadites", "category": "hotel",
        "description": "Beachfront resort in Cap Carbon with water sports and diving centre.",
        "phone_number": "+213 34 11 22 33",
        "address": "Cap Carbon, Bejaia",
        "price_range": "6 500 – 14 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1540202404-a2f29016b523?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 5, "name": "Gouraya Park Hike", "category": "guide",
        "description": "Guided half-day hike through Gouraya National Park with sea cliff views.",
        "phone_number": "+213 661 99 88 77",
        "address": "Parc National de Gouraya, Bejaia",
        "price_range": "700 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=600&q=80",
        "is_premium_only": False,
    },
    # --- Ghardaia (wilaya_id=6) --------------------------------------------
    {
        "wilaya_id": 6, "name": "M'Zab Heritage Tours", "category": "agency",
        "description": "UNESCO pentapolis tours led by certified Mozabite cultural ambassadors.",
        "phone_number": "+213 29 87 65 43",
        "address": "Ghardaia Centre, Ghardaia",
        "price_range": "1 500 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 6, "name": "Hôtel Rostémides", "category": "hotel",
        "description": "Traditional M'Zabre architecture hotel overlooking the Oued M'Zab.",
        "phone_number": "+213 29 88 77 66",
        "address": "Route Touristique, Ghardaia",
        "price_range": "5 000 – 11 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600&q=80",
        "is_premium_only": True,
    },
    # --- Annaba (wilaya_id=7) ----------------------------------------------
    {
        "wilaya_id": 7, "name": "Seybouse International Hotel", "category": "hotel",
        "description": "Modern 4-star hotel near Hippone ruins with business facilities.",
        "phone_number": "+213 38 86 97 97",
        "address": "Route de la Corniche, Annaba",
        "price_range": "8 000 – 18 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 7, "name": "Roman Hippone Archaeological Tour", "category": "guide",
        "description": "Expert-led tour of the ancient Roman city of Hippo Regius.",
        "phone_number": "+213 661 44 55 66",
        "address": "Site archéologique d'Hippone, Annaba",
        "price_range": "600 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1519084360-4a0e3e4e4e96?w=600&q=80",
        "is_premium_only": False,
    },
    # --- Constantine (wilaya_id=8) -----------------------------------------
    {
        "wilaya_id": 8, "name": "Hôtel Cirta Constantine", "category": "hotel",
        "description": "Iconic hotel at 660 m above the Rhummel Gorge with bridge panoramas.",
        "phone_number": "+213 31 92 76 76",
        "address": "Place du 1er Novembre, Constantine",
        "price_range": "7 000 – 15 000 DZD / night",
        "image_url": "https://images.unsplash.com/photo-1548013146-72479768bada?w=600&q=80",
        "is_premium_only": False,
    },
    {
        "wilaya_id": 8, "name": "Gorges du Rhummel Walk", "category": "guide",
        "description": "Guided walk across all 7 suspension bridges over the Rhummel canyon.",
        "phone_number": "+213 31 93 45 67",
        "address": "Pont Sidi M'Cid, Constantine",
        "price_range": "900 DZD / person",
        "image_url": "https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=600&q=80",
        "is_premium_only": False,
    },
]

# Demo users
USERS = [
    {
        "email": "free@dalil.dz",
        "password": "demo1234",
        "is_premium": False,
    },
    {
        "email": "premium@dalil.dz",
        "password": "demo1234",
        "is_premium": True,
    },
]


# ---------------------------------------------------------------------------
# Seeder
# ---------------------------------------------------------------------------
def seed():
    app = create_app()
    with app.app_context():
        # Drop and re-create all tables (dev only)
        db.drop_all()
        db.create_all()
        print("[seed] Tables created.")

        # Seed wilayas
        for w in WILAYAS:
            db.session.add(Wilaya(**w))
        db.session.commit()
        print(f"[seed] {len(WILAYAS)} wilayas inserted.")

        # Seed services
        for s in SERVICES:
            db.session.add(Service(**s))
        db.session.commit()
        print(f"[seed] {len(SERVICES)} services inserted.")

        # Seed demo users
        for u in USERS:
            user = User(email=u["email"], is_premium=u["is_premium"])
            user.set_password(u["password"])
            db.session.add(user)
        db.session.commit()
        print(f"[seed] {len(USERS)} demo users inserted.")
        print("\n[seed] Done! Demo accounts:")
        print("  free@dalil.dz    / demo1234  (free tier)")
        print("  premium@dalil.dz / demo1234  (premium tier)")


if __name__ == "__main__":
    seed()
