"""Seed script — adds demo customer reviews for all seeded products.

Idempotent: skips any product that already has at least one review.
Run:  python seed_reviews.py   (from the backend directory, with .env or default DATABASE_URL)
"""
import asyncio
import os
import uuid
from datetime import datetime, timedelta, timezone

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./luxe.db")

from sqlalchemy import select
from database import async_session_maker, init_db
from models import User, Profile, Product, Review
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Demo reviewers — (email, first, last, city)
REVIEWERS = [
    ("ayesha.r@gmail.com", "Ayesha", "Raza", "Karachi"),
    ("hamza.khan@gmail.com", "Hamza", "Khan", "Lahore"),
    ("sana.meher@gmail.com", "Sana", "Meher", "Islamabad"),
    ("bilal.ali@gmail.com", "Bilal", "Ali", "Faisalabad"),
    ("zara.chaudhry@gmail.com", "Zara", "Chaudhry", "Multan"),
    ("ali.rehman@gmail.com", "Ali", "Rehman", "Peshawar"),
    ("maha.siddiqui@gmail.com", "Maha", "Siddiqui", "Karachi"),
    ("omar.shaikh@gmail.com", "Omar", "Shaikh", "Sialkot"),
]

# Per-product review pool: slug -> list of (rating, title, comment, reviewer_index)
REVIEW_DATA: dict[str, list[tuple[int, str, str, int]]] = {
    "formal-leather-loafers": [
        (5, "Worth every rupee", "Wore these to a wedding last month — got compliments all day. Leather is genuinely premium, not the stiff kind that breaks in over months. These broke in within a week.", 0),
        (5, "Perfect fit", "Size UK 8 fits true. The sole is comfortable enough for a full day on your feet.", 1),
        (4, "Great but a little narrow", "Beautiful craftsmanship, but if you have wider feet go up half a size.", 2),
    ],
    "aviator-sunglasses": [
        (5, "Classic look, modern quality", "Polarized lenses actually work — driving at noon is so much easier. The gold frame feels heavier and more solid than cheap aviators.", 3),
        (5, "Everyone asks where I got these", "Lightweight, no nose pads slipping. Great value.", 4),
        (4, "Sturdy pair", "Good UV protection. The case is basic but the glasses themselves are excellent.", 5),
    ],
    "smart-fitness-band": [
        (5, "Battery lasts the whole week", "I charge it maybe twice a month. Sleep tracking is surprisingly accurate against my old smartwatch.", 6),
        (4, "Great for the price", "Display is bright even in direct sun. Heart rate can lag during very fast runs, but for walking and gym it's spot on.", 1),
        (5, "Lighter than expected", "Wear it 24/7 without noticing it. GPS locks on quickly.", 0),
    ],
    "floral-midi-skirt": [
        (5, "Flowers look printed by hand", "The fabric flows beautifully and the waistband stays put all day. Wore it to a dawat and kept getting asked about it.", 4),
        (4, "Lovely skirt", "Size M is a touch generous — great if you layer over a fitted top. Washes well.", 7),
    ],
    "cashmere-crew-neck-sweater": [
        (5, "Softness I expected from twice the price", "Pure cashmere, no itch at all. The cream color pairs with everything I own.", 2),
        (5, "Bought a second one", "Washed once, still looks brand new. Holds shape perfectly.", 5),
        (4, "Run slightly large", "Drop one size if you want the fitted look. Quality is top notch though.", 6),
    ],
    "hydrating-face-serum": [
        (5, "My skin drinks this up", "No stickiness, absorbs in seconds. Two months in and my skin feels plumper and less tight after cleansing.", 4),
        (4, "Light and effective", "Pairs well under SPF. The pump dispenses just the right amount.", 0),
    ],
    "minimalist-watch": [
        (5, "The sapphire glass is real", "A month of daily wear and not a single scratch. The gold version with the brown strap gets me more compliments.", 3),
        (5, "Dial is gorgeous in person", "Photos undersell it. Movement is quiet and accurate. Band is adjustable for most wrists.", 1),
        (4, "Beautiful timepiece", "A touch thicker than the photos suggest, but the weight feels premium, not heavy.", 7),
    ],
    "leather-messenger-bag": [
        (5, "Laptop fits like it was made for it", "The 13-inch compartment is padded and snug. Leather develops a nice patina — it looks better every month.", 6),
        (5, "Solid stitching", "Zipper is smooth, not the kind that catches. Interior pockets are well thought out.", 2),
        (4, "Roomy and well made", "Gets a little bigger as the leather relaxes. Great for work commutes.", 5),
    ],
    "wireless-earbuds-pro": [
        (5, "ANC actually cancels the metro", "On my daily bus ride the engine noise just disappears. 30 hours total battery is not marketing fluff.", 1),
        (5, "Call quality surprised me", "People on the other end say I sound clearer than on my phone speaker. Fit is secure for workouts.", 0),
        (4, "Excellent for the money", "Sound is warm and full. The case is chunky, so it's not pocket-invisible.", 4),
    ],
    "kids-cotton-tshirt-pack": [
        (5, "Survives a washing machine", "Three weeks of daily wear, colors still bright, no pilling. My kids are hard on clothes.", 3),
        (4, "Soft and comfortable", "Fits true to size. Bought a second pack for my nephew.", 7),
    ],
    "silk-evening-dress": [
        (5, "Photographed like a designer dress", "Wore it to a friend's wedding and it looked like it cost five times the price. The emerald is stunning.", 4),
        (5, "Silk feels like silk", "Lining is smooth, no wrinkling after travel. Size L fits well for my frame.", 2),
    ],
    "designer-flared-jeans": [
        (5, "The high waist is everything", "They lengthen the silhouette beautifully. The vintage wash doesn't fade even after many washes.", 6),
        (4, "Flattering cut", "A little tight across the hips — size up if between sizes. Otherwise great.", 5),
        (5, "Vintage but not scratchy", "Denim is softer than most. Wears in like a favorite within days.", 0),
    ],
    "slim-fit-blazer": [
        (5, "Tailoring without the tailor", "Shoulders sit exactly right. Wool blend breathes well — I wore it through a full wedding season.", 1),
        (5, "My new go-to for office", "Charcoal works with my chinos, trousers, even jeans. Structure holds all day.", 3),
    ],
    "classic-oxford-shirt": [
        (5, "The only white shirt I need", "Crisp collar, dense weave that doesn't go see-through after washes. Machine wash, no iron drama.", 5),
        (4, "Reliable classic", "Cut runs a hair slim — check the size chart. Fabric is well above department-store quality.", 2),
    ],
    "running-sneakers": [
        (5, "Cushioning is unreal", "Went from 5K to a half marathon on these. Feet stay comfortable the whole way.", 7),
        (5, "Light as feathers", "Breathable mesh means my feet don't overheat even in summer. Grips well on wet roads.", 0),
        (4, "Great daily trainer", "Slightly snug toe box — if you size up for running these, stay with your normal size.", 4),
    ],
    "leather-crossbody-bag": [
        (5, "Perfect everyday bag", "Fits phone, wallet, keys and a small notebook. The strap adjusts to cross or shoulder.", 6),
        (4, "Clean minimal design", "Leather is full-grain and ages beautifully. Zip closure is secure.", 3),
    ],
    "floral-summer-dress": [
        (5, "The only thing I wear in June", "Light, airy, and the print is so much better in person. Pockets! Finally.", 2),
        (5, "Wore it to a garden party", "Got so many compliments. Washes cool, dries fast, barely wrinkles.", 1),
    ],
    "oxford-button-down": [
        (4, "Sharp and simple", "Good cotton weight that holds a crease. Button quality is solid, no snapping after washes.", 5),
        (5, "Crisp collar", "Looks expensive for the price. Pairs well with everything in my closet.", 7),
    ],
    "slim-fit-chinos": [
        (5, "Work to weekend", "Charcoal went to a client meeting and to a casual dinner in the same week. They don't wrinkle much.", 3),
        (4, "Clean fit", "Stretch fabric is comfortable but still holds the line. True to size.", 0),
    ],
    "classic-cotton-tshirt": [
        (5, "Heavyweight without being hot", "The fabric has real body to it — hangs straight, no transparency. A staple.", 6),
        (4, "Bought the 3-pack", "Holds color after many washes. Collar keeps its shape.", 4),
    ],
}


async def ensure_reviewer(db, email: str, first: str, last: str) -> str:
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user:
        return user.id
    user = User(
        id=str(uuid.uuid4()),
        email=email,
        hashed_password=pwd_context.hash("luxe-demo-user"),
    )
    db.add(user)
    await db.flush()
    profile = Profile(
        id=str(uuid.uuid4()),
        user_id=user.id,
        first_name=first,
        last_name=last,
        phone=None,
        role="customer",
        is_active=True,
        email_verified=True,
    )
    db.add(profile)
    await db.flush()
    return user.id


async def seed_reviews():
    await init_db()
    async with async_session_maker() as db:
        # Resolve products
        prod_result = await db.execute(select(Product))
        products = {p.slug: p for p in prod_result.scalars().all()}

        created = 0
        for slug, pool in REVIEW_DATA.items():
            product = products.get(slug)
            if not product:
                print(f"WARNING: product '{slug}' not found, skipping")
                continue

            # Idempotency: skip if this product already has reviews
            existing = await db.execute(select(Review.id).where(Review.product_id == product.id).limit(1))
            if existing.scalar_one_or_none():
                print(f"  skip {slug} (already has reviews)")
                continue

            for rating, title, comment, reviewer_idx in pool:
                email, first, last, _city = REVIEWERS[reviewer_idx]
                user_id = await ensure_reviewer(db, email, first, last)
                created_at = (datetime.now(timezone.utc) - timedelta(days=(hash((slug, title)) % 45) + 2))
                review = Review(
                    id=str(uuid.uuid4()),
                    product_id=product.id,
                    user_id=user_id,
                    user_name=f"{first} {last}",
                    rating=rating,
                    title=title,
                    comment=comment,
                    is_verified_purchase=True,
                    is_approved=True,
                    created_at=created_at,
                    updated_at=created_at,
                )
                db.add(review)
                created += 1
            print(f"  +{len(pool)} reviews for {slug}")

        await db.commit()
        print(f"\nSeeded {created} reviews across {len(REVIEW_DATA)} products. Re-run safe — existing reviews are never duplicated.")


if __name__ == "__main__":
    asyncio.run(seed_reviews())
