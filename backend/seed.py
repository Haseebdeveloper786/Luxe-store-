"""Seed script — creates sample categories, products & admin account."""
import asyncio
import uuid
import os

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./luxe.db")

from sqlalchemy import text
from database import async_session_maker, init_db
from models import Category, Product, ProductImage, ProductVariant, User, Profile, HeroBanner, Coupon
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
ADMIN_EMAIL = "haseebdeveloper786@gmail.com"
ADMIN_PASSWORD = "776830010112007raza"


SAMPLE_CATEGORIES = [
    ("men", "Men", "Premium clothing for the modern man", 1),
    ("women", "Women", "Elegant fashion for the contemporary woman", 2),
    ("kids", "Kids", "Stylish and comfortable wear for children", 3),
    ("electronics", "Electronics", "Latest tech gadgets and accessories", 4),
    ("bags", "Bags & Accessories", "Luxury bags, wallets and more", 5),
    ("shoes", "Shoes", "Footwear for every occasion", 6),
    ("watches", "Watches", "Timepieces that define style", 7),
    ("beauty", "Beauty", "Skincare and cosmetics essentials", 8),
]

SAMPLE_PRODUCTS: list[dict] = [
    {
        "name": "Classic Oxford Shirt",
        "slug": "classic-oxford-shirt",
        "category_slug": "men",
        "description": "A timeless Oxford shirt crafted from premium cotton. Perfect for both casual and formal occasions.",
        "short_description": "Premium cotton Oxford shirt",
        "price": 4500,
        "colors": ["white", "blue", "pink"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
        "inventory": 50,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80",
            "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600&q=80",
        ],
    },
    {
        "name": "Slim Fit Blazer",
        "slug": "slim-fit-blazer",
        "category_slug": "men",
        "description": "Tailored slim fit blazer in a premium wool blend. Elevate your formal wardrobe.",
        "short_description": "Slim fit wool-blend blazer",
        "price": 12500,
        "colors": ["navy", "charcoal", "black"],
        "sizes": ["S", "M", "L", "XL"],
        "inventory": 30,
        "is_featured": True,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600&q=80",
        ],
    },
    {
        "name": "Designer Flared Jeans",
        "slug": "designer-flared-jeans",
        "category_slug": "women",
        "description": "High-waist flared jeans with vintage wash. A must-have for any stylish wardrobe.",
        "short_description": "Vintage wash flared jeans",
        "price": 5500,
        "colors": ["light blue", "dark blue", "black"],
        "sizes": ["XS", "S", "M", "L", "XL"],
        "inventory": 40,
        "is_featured": False,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&q=80",
        ],
    },
    {
        "name": "Silk Evening Dress",
        "slug": "silk-evening-dress",
        "category_slug": "women",
        "description": "Elegant silk evening dress with a flowing silhouette. Perfect for special occasions.",
        "short_description": "Luxurious silk evening dress",
        "price": 18000,
        "colors": ["black", "burgundy", "emerald"],
        "sizes": ["XS", "S", "M", "L"],
        "inventory": 20,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80",
        ],
    },
    {
        "name": "Kids Cotton T-Shirt Pack",
        "slug": "kids-cotton-tshirt-pack",
        "category_slug": "kids",
        "description": "Pack of 3 soft cotton t-shirts for kids. Comfortable and durable for everyday play.",
        "short_description": "3-pack kids cotton tees",
        "price": 2500,
        "colors": ["red", "blue", "green"],
        "sizes": ["2Y", "4Y", "6Y", "8Y", "10Y"],
        "inventory": 60,
        "is_featured": False,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=600&q=80",
        ],
    },
    {
        "name": "Wireless Earbuds Pro",
        "slug": "wireless-earbuds-pro",
        "category_slug": "electronics",
        "description": "Premium wireless earbuds with active noise cancellation and 30-hour battery life.",
        "short_description": "ANC wireless earbuds",
        "price": 15000,
        "colors": ["white", "black"],
        "sizes": ["one-size"],
        "inventory": 25,
        "is_featured": True,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1590658268037-6bf12f032f55?w=600&q=80",
        ],
    },
    {
        "name": "Leather Messenger Bag",
        "slug": "leather-messenger-bag",
        "category_slug": "bags",
        "description": "Handcrafted genuine leather messenger bag. Spacious interior with laptop compartment.",
        "short_description": "Genuine leather messenger bag",
        "price": 8500,
        "colors": ["brown", "black"],
        "sizes": ["one-size"],
        "inventory": 15,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&q=80",
        ],
    },
    {
        "name": "Running Sneakers",
        "slug": "running-sneakers",
        "category_slug": "shoes",
        "description": "Lightweight running sneakers with responsive cushioning. Breathable mesh upper.",
        "short_description": "Lightweight running shoes",
        "price": 7500,
        "colors": ["white", "black", "red"],
        "sizes": ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"],
        "inventory": 35,
        "is_featured": False,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
        ],
    },
    {
        "name": "Minimalist Watch",
        "slug": "minimalist-watch",
        "category_slug": "watches",
        "description": "Elegant minimalist watch with Japanese quartz movement. Sapphire crystal glass.",
        "short_description": "Minimalist analog watch",
        "price": 6000,
        "colors": ["silver", "gold", "rose gold"],
        "sizes": ["one-size"],
        "inventory": 20,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600&q=80",
        ],
    },
    {
        "name": "Hydrating Face Serum",
        "slug": "hydrating-face-serum",
        "category_slug": "beauty",
        "description": "Hyaluronic acid face serum for deep hydration. Suitable for all skin types.",
        "short_description": "HA hydrating face serum",
        "price": 3500,
        "colors": ["clear"],
        "sizes": ["30ml", "50ml"],
        "inventory": 40,
        "is_featured": False,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&q=80",
        ],
    },
    {
        "name": "Cashmere Crew Neck Sweater",
        "slug": "cashmere-crew-neck-sweater",
        "category_slug": "men",
        "description": "Pure cashmere crew neck sweater. Incredibly soft and warm for the winter season.",
        "short_description": "100% cashmere sweater",
        "price": 9500,
        "colors": ["cream", "grey", "navy"],
        "sizes": ["S", "M", "L", "XL"],
        "inventory": 25,
        "is_featured": True,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1614975059251-992f1189d4e0?w=600&q=80",
        ],
    },
    {
        "name": "Floral Midi Skirt",
        "slug": "floral-midi-skirt",
        "category_slug": "women",
        "description": "Beautiful floral print midi skirt with elastic waistband. Flowy and feminine.",
        "short_description": "Floral print midi skirt",
        "price": 4200,
        "colors": ["floral pink", "floral blue"],
        "sizes": ["XS", "S", "M", "L"],
        "inventory": 30,
        "is_featured": False,
        "is_new_arrival": True,
        "images": [
            "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=600&q=80",
        ],
    },
    {
        "name": "Smart Fitness Band",
        "slug": "smart-fitness-band",
        "category_slug": "electronics",
        "description": "Track your fitness goals with heart rate monitoring, sleep tracking and GPS.",
        "short_description": "Fitness tracker band",
        "price": 5500,
        "colors": ["black", "pink", "blue"],
        "sizes": ["one-size"],
        "inventory": 20,
        "is_featured": False,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600&q=80",
        ],
    },
    {
        "name": "Aviator Sunglasses",
        "slug": "aviator-sunglasses",
        "category_slug": "bags",
        "description": "Classic aviator sunglasses with UV400 protection. Polarized lenses included.",
        "short_description": "UV400 aviator sunglasses",
        "price": 3000,
        "colors": ["gold", "silver"],
        "sizes": ["one-size"],
        "inventory": 45,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=600&q=80",
        ],
    },
    {
        "name": "Formal Leather Loafers",
        "slug": "formal-leather-loafers",
        "category_slug": "shoes",
        "description": "Hand-stitched Italian leather loafers. Comfortable sole with premium finish.",
        "short_description": "Italian leather loafers",
        "price": 9000,
        "colors": ["brown", "black"],
        "sizes": ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"],
        "inventory": 18,
        "is_featured": True,
        "is_new_arrival": False,
        "images": [
            "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=600&q=80",
        ],
    },
]


async def seed():
    async with async_session_maker() as db:
        # Create admin user if not exists
        from sqlalchemy import select as sa_select
        existing = await db.execute(sa_select(User).where(User.email == ADMIN_EMAIL))
        if not existing.scalar_one_or_none():
            admin_user = User(id=str(uuid.uuid4()), email=ADMIN_EMAIL, hashed_password=pwd_context.hash(ADMIN_PASSWORD))
            admin_profile = Profile(
                id=str(uuid.uuid4()), user_id=admin_user.id,
                first_name="Admin", last_name="User", role="admin", is_active=True,
            )
            db.add(admin_user)
            db.add(admin_profile)
            print(f"Created admin user: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")

        # Create categories
        for slug, name, desc, sort_order in SAMPLE_CATEGORIES:
            result = await db.execute(sa_select(Category).where(Category.slug == slug))
            if not result.scalar_one_or_none():
                cat = Category(id=str(uuid.uuid4()), name=name, slug=slug, description=desc, sort_order=sort_order)
                db.add(cat)
                print(f"Created category: {name}")

        await db.commit()

        # Get category map
        cat_result = await db.execute(sa_select(Category))
        cat_map = {c.slug: c for c in cat_result.scalars().all()}

        # Seed products
        for prod_data in SAMPLE_PRODUCTS:
            existing = await db.execute(sa_select(Product).where(Product.slug == prod_data["slug"]))
            if existing.scalar_one_or_none():
                continue

            category = cat_map.get(prod_data["category_slug"])
            if not category:
                print(f"WARNING: Category '{prod_data['category_slug']}' not found, skipping")
                continue

            product_id = str(uuid.uuid4())
            product = Product(
                id=product_id,
                category_id=category.id,
                name=prod_data["name"],
                slug=prod_data["slug"],
                description=prod_data["description"],
                short_description=prod_data["short_description"],
                is_featured=prod_data.get("is_featured", False),
                is_new_arrival=prod_data.get("is_new_arrival", False),
                is_bestseller=False,
                is_on_sale=False,
                is_active=True,
                fabric=None,
                care_instructions=None,
            )
            db.add(product)

            # Insert images
            for idx, img_url in enumerate(prod_data.get("images", [])):
                img = ProductImage(id=str(uuid.uuid4()), product_id=product_id, url=img_url, sort_order=idx, is_primary=(idx == 0))
                db.add(img)

            # Insert variants
            color_idx = 0
            for color in prod_data["colors"]:
                for size in prod_data["sizes"]:
                    variant_id = str(uuid.uuid4())
                    sku = f"{prod_data['slug'][:6].upper()}-{str(color_idx).zfill(2)}-{size}"
                    variant = ProductVariant(
                        id=variant_id,
                        product_id=product_id,
                        color=color,
                        size=size,
                        sku=sku,
                        price=prod_data["price"],
                        compare_at_price=None,
                        inventory_quantity=prod_data.get("inventory", 10),
                        is_active=True,
                    )
                    db.add(variant)
                color_idx += 1

        await db.commit()
        print(f"Seeded {len(SAMPLE_PRODUCTS)} products across {len(SAMPLE_CATEGORIES)} categories")

        # Seed hero banners
        SAMPLE_BANNERS = [
            {
                "title": "New Season Collection",
                "subtitle": "Elevate Your Style",
                "description": "Discover our latest arrivals crafted for the modern individual.",
                "cta_text": "Shop Now",
                "cta_link": "/shop?new=true",
                "image_url": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&q=80",
                "is_active": True,
                "sort_order": 1,
            },
            {
                "title": "Summer Essentials",
                "subtitle": "Light & Breathable",
                "description": "Stay cool with our premium summer collection.",
                "cta_text": "Explore",
                "cta_link": "/shop?category=men",
                "image_url": "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1600&q=80",
                "is_active": True,
                "sort_order": 2,
            },
            {
                "title": "Luxury Timepieces",
                "subtitle": "Precision Meets Elegance",
                "description": "Handcrafted watches for those who value tradition.",
                "cta_text": "View Collection",
                "cta_link": "/shop?category=watches",
                "image_url": "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=1600&q=80",
                "is_active": True,
                "sort_order": 3,
            },
        ]

        from datetime import datetime, timezone
        for banner_data in SAMPLE_BANNERS:
            existing = await db.execute(sa_select(HeroBanner).where(HeroBanner.title == banner_data["title"]))
            if not existing.scalar_one_or_none():
                banner = HeroBanner(
                    id=str(uuid.uuid4()),
                    title=banner_data["title"],
                    subtitle=banner_data.get("subtitle"),
                    description=banner_data.get("description"),
                    cta_text=banner_data["cta_text"],
                    cta_link=banner_data["cta_link"],
                    secondary_cta_text=None,
                    secondary_cta_link=None,
                    image_url=banner_data["image_url"],
                    mobile_image_url=None,
                    is_active=banner_data.get("is_active", True),
                    sort_order=banner_data.get("sort_order", 0),
                    created_at=datetime.now(timezone.utc),
                    updated_at=datetime.now(timezone.utc),
                )
                db.add(banner)
                print(f"Created banner: {banner_data['title']}")

        await db.commit()
        print(f"Seeded {len(SAMPLE_BANNERS)} hero banners")

        # Seed coupons (welcome + general promo codes advertised in the store)
        from datetime import timedelta
        SAMPLE_COUPONS = [
            # code, discount %, min purchase, usage limit, days until expiry
            ("WELCOME10", 10, 0, 1000, 365),
            ("LUXE15", 15, 5000, 500, 180),
            ("EID20", 20, 10000, 200, 90),
        ]
        now = datetime.now(timezone.utc)
        for code, pct, min_p, limit, days in SAMPLE_COUPONS:
            existing = await db.execute(sa_select(Coupon).where(Coupon.code == code))
            if not existing.scalar_one_or_none():
                coupon = Coupon(
                    id=str(uuid.uuid4()),
                    code=code,
                    discount_percentage=pct,
                    min_purchase=min_p,
                    usage_limit=limit,
                    used_count=0,
                    expires_at=now + timedelta(days=days),
                    is_active=True,
                )
                db.add(coupon)
                print(f"Created coupon: {code} ({pct}% off)")
        await db.commit()
        print(f"Seeded {len(SAMPLE_COUPONS)} coupons")


if __name__ == "__main__":
    asyncio.run(init_db())
    asyncio.run(seed())
