import json
import logging
import os
from decimal import Decimal
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent


def _ensure_django():
    import django

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
    if not django.apps.apps.ready:
        django.setup()


def _load_seed_media():
    candidates = [
        BASE_DIR / "seed-media.json",
        BASE_DIR / "seed_media" / "seed-media.json",
        BASE_DIR.parent / "scripts" / "seed-media.json",
    ]
    seed_media_path = next((p for p in candidates if p.exists()), None)
    if not seed_media_path:
        logger.warning("Seed media mapping not found; checked: %s", ", ".join(str(p) for p in candidates))
        return {}
    with seed_media_path.open("r", encoding="utf-8-sig") as f:
        return {item["name"]: item for item in json.load(f)}


def run():
    _ensure_django()

    from apps.attachments.models import Attachment
    from apps.catalog.models import Category, Product, ProductAttribute

    logger.info("Starting comprehensive database seed for Catalog (50 Products)...")

    logger.info("Clearing existing Catalog data...")
    Attachment.objects.filter(related_type=Attachment.AttachmentRelatedType.PRODUCT).delete()
    ProductAttribute.objects.all().delete()
    Product.objects.all().delete()
    Category.objects.all().delete()

    logger.info("Creating Parent Categories...")
    electronics = Category.objects.create(name="Electronics", description="Gadgets, computers, audio, and devices")
    clothing = Category.objects.create(name="Clothing", description="Apparel, footwear, and accessories")
    home = Category.objects.create(name="Home & Garden", description="Furniture, kitchen appliances, and home decor")
    sports = Category.objects.create(name="Sports", description="Sporting goods, fitness, and outdoor equipment")

    logger.info("Creating Subcategories...")
    phones = Category.objects.create(name="Smartphones", parent_id=electronics)
    laptops = Category.objects.create(name="Laptops", parent_id=electronics)
    tablets = Category.objects.create(name="Tablets", parent_id=electronics)
    audio = Category.objects.create(name="Audio", parent_id=electronics)
    wearables = Category.objects.create(name="Wearables", parent_id=electronics)
    accessories = Category.objects.create(name="Accessories", parent_id=electronics)

    shirts = Category.objects.create(name="Shirts", parent_id=clothing)
    pants = Category.objects.create(name="Pants", parent_id=clothing)
    shoes = Category.objects.create(name="Shoes", parent_id=clothing)
    outerwear = Category.objects.create(name="Outerwear", parent_id=clothing)

    furniture = Category.objects.create(name="Furniture", parent_id=home)
    decor = Category.objects.create(name="Decor", parent_id=home)
    kitchen = Category.objects.create(name="Kitchen", parent_id=home)

    fitness = Category.objects.create(name="Fitness", parent_id=sports)

    products_data = [
        {"name": "iPhone 15", "description": "The standard iPhone 15 with Dynamic Island, 48MP Main camera, and USB-C.", "price": "799.00", "category": phones, "quantity": 100, "attributes": [("Color", "Blue"), ("Storage", "128GB"), ("Screen", "6.1-inch")]},
        {"name": "iPhone 15 Plus", "description": "The iPhone 15 with a larger display and exceptional battery life.", "price": "899.00", "category": phones, "quantity": 80, "attributes": [("Color", "Pink"), ("Storage", "256GB"), ("Screen", "6.7-inch")]},
        {"name": "iPhone 15 Pro", "description": "Pro-level performance with a lightweight aerospace-grade titanium design and A17 Pro chip.", "price": "999.00", "category": phones, "quantity": 60, "attributes": [("Color", "Natural Titanium"), ("Storage", "128GB"), ("Screen", "6.1-inch")]},
        {"name": "iPhone 15 Pro Max", "description": "The ultimate iPhone with a 5x Telephoto camera, titanium frame, and unmatched battery life.", "price": "1199.00", "category": phones, "quantity": 50, "attributes": [("Color", "Blue Titanium"), ("Storage", "256GB"), ("Screen", "6.7-inch")]},
        {"name": "Samsung Galaxy S24 Ultra", "description": "Galaxy AI powerhouse featuring titanium frame, built-in S Pen, and 200MP camera system.", "price": "1299.00", "category": phones, "quantity": 40, "attributes": [("Color", "Titanium Gray"), ("Storage", "512GB"), ("RAM", "12GB")]},
        {"name": "Google Pixel 8 Pro", "description": "Google Tensor G3 chip, best-in-class computational photography, and all-day battery life.", "price": "999.00", "category": phones, "quantity": 45, "attributes": [("Color", "Bay Blue"), ("Storage", "128GB"), ("Camera", "50MP Triple")]},
        {"name": "OnePlus 12", "description": "Snapdragon 8 Gen 3 flagship with 5400mAh battery, 100W SUPERVOOC charging, and 4th Gen Hasselblad camera.", "price": "799.00", "category": phones, "quantity": 55, "attributes": [("Color", "Silky Black"), ("Storage", "256GB"), ("RAM", "12GB")]},
        {"name": "MacBook Air M3 (13-inch)", "description": "Incredibly thin and fast laptop with the M3 chip, up to 18 hours of battery, and Liquid Retina display.", "price": "1099.00", "category": laptops, "quantity": 65, "attributes": [("Color", "Midnight"), ("Storage", "256GB SSD"), ("Memory", "8GB")]},
        {"name": "MacBook Pro 16-inch M3 Max", "description": "The ultimate laptop for professionals. Desktop-class performance in a portable chassis.", "price": "3499.00", "category": laptops, "quantity": 15, "attributes": [("Color", "Space Black"), ("Storage", "1TB SSD"), ("Memory", "36GB Unified")]},
        {"name": "Dell XPS 15", "description": "Stunning 15.6-inch OLED InfinityEdge display with 13th Gen Intel Core i7 and RTX graphics.", "price": "1899.00", "category": laptops, "quantity": 30, "attributes": [("Processor", "Intel Core i7-13700H"), ("RAM", "16GB"), ("Storage", "512GB SSD")]},
        {"name": "ThinkPad X1 Carbon Gen 11", "description": "Ultralight enterprise flagship laptop engineered with carbon fiber and legendary keyboard ergonomics.", "price": "1699.00", "category": laptops, "quantity": 25, "attributes": [("Processor", "Intel Core i7"), ("Display", "14-inch 2.8K OLED"), ("Weight", "1.12 kg")]},
        {"name": "ASUS ROG Zephyrus G14", "description": "Ultraportable gaming laptop with AMD Ryzen 9, NVIDIA RTX 4070, and brilliant ROG Nebula OLED display.", "price": "1799.00", "category": laptops, "quantity": 20, "attributes": [("GPU", "RTX 4070"), ("Processor", "AMD Ryzen 9"), ("RAM", "32GB")]},
        {"name": "iPad 11th Gen", "description": "All-screen design with 10.9-inch Liquid Retina display, A15 Bionic chip, and USB-C connectivity.", "price": "499.00", "category": tablets, "quantity": 50, "attributes": [("Color", "Silver"), ("Storage", "128GB"), ("Connectivity", "Wi-Fi")]},
        {"name": "iPad 9th Gen", "description": "Classic 10.2-inch Retina display with True Tone, A13 Bionic chip, and Apple Pencil support.", "price": "329.00", "category": tablets, "quantity": 60, "attributes": [("Color", "Space Gray"), ("Storage", "64GB"), ("Touch ID", "Yes")]},
        {"name": "Samsung Galaxy Tab S10", "description": "Premium Android tablet with Dynamic AMOLED 2X display, S Pen included, and IP68 water resistance.", "price": "799.00", "category": tablets, "quantity": 35, "attributes": [("Color", "Moonstone Gray"), ("Storage", "256GB"), ("Pen", "Included")]},
        {"name": "AirPods Pro (2nd Generation)", "description": "Active Noise Cancellation, Transparency mode, Personalized Spatial Audio, and USB-C MagSafe case.", "price": "249.00", "category": audio, "quantity": 120, "attributes": [("Connection", "Bluetooth 5.3"), ("Chip", "Apple H2"), ("Battery Life", "Up to 30 hours")]},
        {"name": "Sony WH-1000XM5", "description": "Industry-leading noise cancelling headphones with two processors, 8 microphones, and 30-hour battery.", "price": "399.00", "category": audio, "quantity": 50, "attributes": [("Color", "Silver"), ("Battery Life", "30 Hours"), ("Driver Unit", "30mm")]},
        {"name": "Bose QuietComfort 45", "description": "Iconic quiet, lightweight comfort, and proprietary acoustic technology for deep, clear sound.", "price": "329.00", "category": audio, "quantity": 40, "attributes": [("Color", "Triple Black"), ("Battery", "24 Hours"), ("Noise Cancelling", "Active")]},
        {"name": "JBL Flip 6 Bluetooth Speaker", "description": "Bold sound for every adventure. 2-way speaker system, IP67 waterproof and dustproof, 12 hours playtime.", "price": "129.00", "category": audio, "quantity": 85, "attributes": [("Color", "Squad Green"), ("Waterproof", "IP67"), ("Battery", "12 Hours")]},
        {"name": "Apple Watch Series 9", "description": "S9 SiP chip with double tap gesture, brighter display, on-device Siri, and advanced health sensors.", "price": "399.00", "category": wearables, "quantity": 70, "attributes": [("Case Size", "45mm"), ("Connectivity", "GPS"), ("Color", "Midnight")]},
        {"name": "Samsung Galaxy Watch 6", "description": "Personalized health tracking, improved sleep coaching, thinner bezel, and crystal-clear sapphire glass.", "price": "299.00", "category": wearables, "quantity": 55, "attributes": [("Case Size", "44mm"), ("Sensor", "BioActive"), ("Battery", "40 Hours")]},
        {"name": "Logitech MX Master 3S", "description": "Performance wireless mouse with 8K DPI any-surface tracking, quiet clicks, and MagSpeed scrolling.", "price": "99.00", "category": accessories, "quantity": 110, "attributes": [("DPI", "8000"), ("Battery", "70 Days"), ("Connectivity", "Bluetooth / Bolt")]},
        {"name": "Keychron K2 Mechanical Keyboard", "description": "Compact 75% layout wireless mechanical keyboard with hot-swappable Gateron G Pro switches and Mac/Win support.", "price": "89.00", "category": accessories, "quantity": 75, "attributes": [("Switch", "Gateron Brown"), ("Backlight", "RGB"), ("Layout", "75%")]},
        {"name": "Classic White Oxford Shirt", "description": "100% premium cotton button-down Oxford shirt tailored for a timeless smart-casual silhouette.", "price": "65.00", "category": shirts, "quantity": 150, "attributes": [("Size", "M"), ("Color", "White"), ("Material", "100% Cotton")]},
        {"name": "Casual Graphic Tee", "description": "Heavyweight vintage-washed cotton t-shirt with a contemporary minimalist chest graphic.", "price": "32.00", "category": shirts, "quantity": 200, "attributes": [("Size", "L"), ("Color", "Washed Black"), ("Material", "Organic Cotton")]},
        {"name": "Flannel Lumberjack Shirt", "description": "Warm brushed cotton plaid flannel shirt designed with dual chest pockets and durable stitching.", "price": "58.00", "category": shirts, "quantity": 90, "attributes": [("Size", "XL"), ("Color", "Red/Black Plaid"), ("Pattern", "Buffalo Check")]},
        {"name": "Linen Summer Button-Down Shirt", "description": "Breathable pure French linen short-sleeve shirt crafted for warm weather comfort.", "price": "49.00", "category": shirts, "quantity": 110, "attributes": [("Size", "L"), ("Color", "Beige"), ("Material", "100% Linen")]},
        {"name": "Merino Wool Polo Shirt", "description": "Ultra-fine merino wool knit polo offering natural temperature regulation and odor resistance.", "price": "78.00", "category": shirts, "quantity": 65, "attributes": [("Size", "M"), ("Color", "Navy Blue"), ("Knit", "18.5 Micron")]},
        {"name": "Levi's 511 Slim Fit Jeans", "description": "The modern slim-fit denim icon with added stretch for all-day mobility and classic styling.", "price": "79.50", "category": pants, "quantity": 120, "attributes": [("Waist", "32"), ("Inseam", "32"), ("Wash", "Dark Indigo")]},
        {"name": "Performance Chinos", "description": "Wrinkle-resistant four-way stretch chinos combining office style with athletic ease.", "price": "88.00", "category": pants, "quantity": 85, "attributes": [("Waist", "34"), ("Color", "Khaki"), ("Fit", "Athletic Tapered")]},
        {"name": "Relaxed Fit Cargo Pants", "description": "Durable cotton-twill cargo pants with functional utility pockets and an easy relaxed fit.", "price": "68.00", "category": pants, "quantity": 95, "attributes": [("Waist", "32"), ("Color", "Olive Green"), ("Pockets", "6-Pocket")]},
        {"name": "Athletic French Terry Joggers", "description": "Plush French terry sweatpants with ribbed ankle cuffs and an adjustable drawstring waistband.", "price": "52.00", "category": pants, "quantity": 130, "attributes": [("Size", "M"), ("Color", "Heather Gray"), ("Fabric", "Cotton Terry")]},
        {"name": "Nike Air Zoom Pegasus 40", "description": "The reliable, comfortable, daily workhorse running shoe with responsive Zoom Air cushioning.", "price": "130.00", "category": shoes, "quantity": 70, "attributes": [("Size", "10.5"), ("Color", "White/Black"), ("Terrain", "Road Running")]},
        {"name": "Classic Leather Oxford Shoes", "description": "Handcrafted full-grain Italian leather dress shoes with Goodyear welted leather soles.", "price": "195.00", "category": shoes, "quantity": 40, "attributes": [("Size", "10"), ("Color", "Cognac Brown"), ("Sole", "Leather")]},
        {"name": "Vans Old Skool", "description": "The legendary skate shoe with durable canvas and suede uppers and signature waffle outsoles.", "price": "70.00", "category": shoes, "quantity": 140, "attributes": [("Size", "9.5"), ("Color", "Black/White"), ("Type", "Skate Sneaker")]},
        {"name": "Adidas Ultraboost Light", "description": "Lightest Boost cushioning yet for epic energy return across short or long-distance runs.", "price": "190.00", "category": shoes, "quantity": 60, "attributes": [("Size", "11"), ("Color", "Core Black"), ("Cushion", "Boost Light")]},
        {"name": "Chelsea Leather Boots", "description": "Sleek pull-on leather Chelsea boots with elastic side gussets and weather-resistant outsoles.", "price": "165.00", "category": shoes, "quantity": 45, "attributes": [("Size", "10.5"), ("Color", "Dark Brown"), ("Leather", "Full Grain")]},
        {"name": "Classic Denim Jacket", "description": "Heavyweight 14oz rigid denim trucker jacket with button-flap chest pockets and brass hardware.", "price": "98.00", "category": outerwear, "quantity": 65, "attributes": [("Size", "L"), ("Color", "Washed Medium Blue"), ("Hardware", "Antique Brass")]},
        {"name": "Insulated Down Puffer Jacket", "description": "700-fill power responsibly-sourced down jacket with water-repellent shell for cold winter days.", "price": "180.00", "category": outerwear, "quantity": 50, "attributes": [("Size", "M"), ("Color", "Matte Black"), ("Insulation", "700 Fill Down")]},
        {"name": "Herman Miller Aeron Chair", "description": "The gold standard of ergonomic office seating with breathable Pellicle mesh and PostureFit SL.", "price": "1295.00", "category": furniture, "quantity": 25, "attributes": [("Size", "Size B (Medium)"), ("Color", "Graphite"), ("Armrests", "Fully Adjustable")]},
        {"name": "Mid-Century Modern Velvet Sofa", "description": "Three-seater tailored sofa in emerald velvet with solid walnut tapered legs and bolster pillows.", "price": "899.00", "category": furniture, "quantity": 12, "attributes": [("Color", "Emerald Green"), ("Seating Capacity", "3 People"), ("Frame", "Solid Wood")]},
        {"name": "Solid Oak Minimalist Coffee Table", "description": "Scandi-inspired solid white oak coffee table with softened rounded edges and durable clear matte finish.", "price": "249.00", "category": furniture, "quantity": 20, "attributes": [("Wood", "White Oak"), ("Dimensions", "48 x 22 in"), ("Finish", "Matte Poly")]},
        {"name": "Ergonomic Electric Standing Desk", "description": "Dual-motor motorized height adjustable standing desk with memory presets and anti-collision sensor.", "price": "429.00", "category": furniture, "quantity": 30, "attributes": [("Top Size", "55 x 28 in"), ("Motors", "Dual Motor"), ("Range", "28 - 48 in")]},
        {"name": "Ceramic Table Lamp", "description": "Warm, ambient lighting for your bedside or living room table.", "price": "75.00", "category": decor, "quantity": 50, "attributes": [("Base", "Stoneware"), ("Shade", "Linen"), ("Height", "18-inch")]},
        {"name": "Geometric Area Rug", "description": "Plush low-shed area rug with modern abstract patterns to elevate living spaces.", "price": "180.00", "category": decor, "quantity": 35, "attributes": [("Dimensions", "5x7 ft"), ("Material", "Polypropylene"), ("Color", "Ivory/Grey")]},
        {"name": "Nordic Wall Clock", "description": "Silent non-ticking minimalist wall clock with natural wooden frame and clean typographic face.", "price": "45.00", "category": decor, "quantity": 80, "attributes": [("Diameter", "12-inch"), ("Movement", "Silent Quartz"), ("Frame", "Natural Birch")]},
        {"name": "Breville Barista Express", "description": "All-in-one espresso machine with integrated precision conical burr grinder and steam wand.", "price": "699.95", "category": kitchen, "quantity": 25, "attributes": [("Pressure", "15 Bar Italian Pump"), ("Material", "Brushed Stainless Steel")]},
        {"name": "Le Creuset Dutch Oven", "description": "Enameled cast iron round Dutch oven renowned for superior heat retention and distribution.", "price": "420.00", "category": kitchen, "quantity": 30, "attributes": [("Capacity", "5.5 Qt"), ("Color", "Cerise Red"), ("Material", "Enameled Cast Iron")]},
        {"name": "Vitamix 5200 Professional Blender", "description": "Commercial-grade variable speed blender built to process whole fruits, smoothies, soups, and nut butters.", "price": "449.00", "category": kitchen, "quantity": 35, "attributes": [("Container", "64 oz"), ("Motor", "2.0 Peak HP"), ("Blades", "Laser-Cut Stainless Steel")]},
        {"name": "Adjustable Dumbbell Set", "description": "Space-saving dumbbell set that replaces 15 individual weights with a quick-turn dial system.", "price": "399.00", "category": fitness, "quantity": 40, "attributes": [("Max Weight", "52.5 lbs"), ("Increments", "2.5 - 5 lbs"), ("Quantity", "Pair")]},
    ]

    seed_media = _load_seed_media()
    cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME") or os.getenv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME")
    use_cloudinary_ids = os.getenv("SEED_USE_CLOUDINARY_IDS", "1") != "0" and bool(cloud_name)
    local_base_url = (os.getenv("BACKEND_URL") or os.getenv("FRONTEND_URL") or "http://localhost:8000").rstrip("/")
    use_local_media = os.getenv("SEED_USE_LOCAL_MEDIA", "0") == "1"

    logger.info("Creating %d Products and attaching seed images...", len(products_data))

    for index, p_data in enumerate(products_data):
        logger.info("[%d/%d] Processing: %s", index + 1, len(products_data), p_data["name"])
        try:
            product = Product.objects.create(
                name=p_data["name"],
                description=p_data["description"],
                price=Decimal(p_data["price"]),
                category_id=p_data["category"],
                quantity=p_data["quantity"],
                is_featured=True,
            )

            for attr_name, attr_value in p_data["attributes"]:
                ProductAttribute.objects.create(product_id=product, name=attr_name, value=attr_value)

            media = seed_media.get(product.name)
            source_url = (media or {}).get("sourceUrl")
            file_name = (media or {}).get("fileName") or (source_url.split("/")[-1] if source_url else f"{product.name}.jpg")
            ext = os.path.splitext(file_name)[1].lower()
            file_type = "image/png" if ext == ".png" else ("image/webp" if ext == ".webp" else "image/jpeg")

            if media and use_cloudinary_ids:
                public_id = media["publicId"]
                cloudinary_path = f"{public_id}{ext}"
                direct_url = f"https://res.cloudinary.com/{cloud_name}/image/upload/{cloudinary_path}"
            elif media and use_local_media:
                direct_url = f"{local_base_url}{media['publicRelativePath']}"
                cloudinary_path = media["publicRelativePath"].lstrip("/")
            elif source_url:
                direct_url = source_url
                cloudinary_path = direct_url.split("/upload/")[-1].split("/", 1)[-1] if "/upload/" in direct_url else direct_url
            else:
                direct_url = None
                cloudinary_path = None

            if direct_url and cloudinary_path:
                Attachment.objects.create(
                    related_type=Attachment.AttachmentRelatedType.PRODUCT,
                    related_id=product.product_id,
                    file=cloudinary_path,
                    file_name=file_name,
                    original_name=file_name,
                    file_type=file_type,
                    url=direct_url,
                    display_order=0,
                )
                logger.info("Attached image for %s: %s", product.name, file_name)

        except Exception as e:
            logger.error("Failed to create %s: %s", p_data["name"], e)

    logger.info("Seed complete! Added %d products with seed images.", len(products_data))


if __name__ == "__main__":
    run()
