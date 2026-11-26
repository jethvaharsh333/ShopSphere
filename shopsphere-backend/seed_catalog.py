import os
import sys
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

# Auto-detect and bootstrap virtual environment if current python lacks Django
VENV_CANDIDATES = [
    BASE_DIR / '.venv' / 'Scripts' / 'python.exe',        # Windows: shopsphere-backend/.venv
    BASE_DIR.parent / '.venv' / 'Scripts' / 'python.exe', # Windows: root/.venv
    BASE_DIR / '.venv' / 'bin' / 'python',               # Unix: shopsphere-backend/.venv
    BASE_DIR.parent / '.venv' / 'bin' / 'python',        # Unix: root/.venv
]

try:
    import django
except ImportError:
    found_venv = None
    for candidate in VENV_CANDIDATES:
        if candidate.exists():
            found_venv = candidate
            break

    if found_venv and os.environ.get('_AUTORUN_VENV') != '1':
        os.environ['_AUTORUN_VENV'] = '1'
        sys.exit(subprocess.call([str(found_venv)] + sys.argv))
    
    print("Error: Could not import 'django' in current Python environment.")
    print("\nPlease activate the project's virtual environment before running:")
    print("  cd shopsphere-backend")
    print("  .\\.venv\\Scripts\\Activate.ps1")
    print("  python seed_catalog.py")
    sys.exit(1)

import urllib.request
from django.core.files.base import ContentFile
from decimal import Decimal
import logging
import time

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.catalog.models import Category, Product, ProductAttribute
from apps.attachments.models import Attachment

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def download_image(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        response = urllib.request.urlopen(req, timeout=10)
        return response.read()
    except Exception as e:
        logger.error(f"Failed to download image from {url}: {e}")
        return None

def run():
    logger.info("Starting comprehensive database seed for Catalog (50 Products)...")

    # Clear existing data safely
    logger.info("Clearing existing Catalog data...")
    Attachment.objects.filter(related_type=Attachment.AttachmentRelatedType.PRODUCT).delete()
    ProductAttribute.objects.all().delete()
    Product.objects.all().delete()
    Category.objects.all().delete()

    # 1. Create Parent Categories
    logger.info("Creating Parent Categories...")
    electronics = Category.objects.create(name="Electronics", description="Gadgets, computers, audio, and devices")
    clothing = Category.objects.create(name="Clothing", description="Apparel, footwear, and accessories")
    home = Category.objects.create(name="Home & Garden", description="Furniture, kitchen appliances, and home decor")
    sports = Category.objects.create(name="Sports", description="Sporting goods, fitness, and outdoor equipment")

    # 2. Create Subcategories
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

    # 3. 50 High-Quality Curated Products
    products_data = [
        # ==========================================================
        # ELECTRONICS - SMARTPHONES (7)
        # ==========================================================
        {
            "name": "iPhone 15",
            "description": "The standard iPhone 15 with Dynamic Island, 48MP Main camera, and USB-C.",
            "price": "799.00",
            "category": phones,
            "quantity": 100,
            "attributes": [("Color", "Blue"), ("Storage", "128GB"), ("Screen", "6.1-inch")],
        },
        {
            "name": "iPhone 15 Plus",
            "description": "The iPhone 15 with a larger display and exceptional battery life.",
            "price": "899.00",
            "category": phones,
            "quantity": 80,
            "attributes": [("Color", "Pink"), ("Storage", "256GB"), ("Screen", "6.7-inch")],
        },
        {
            "name": "iPhone 15 Pro",
            "description": "Pro-level performance with a lightweight aerospace-grade titanium design and A17 Pro chip.",
            "price": "999.00",
            "category": phones,
            "quantity": 60,
            "attributes": [("Color", "Natural Titanium"), ("Storage", "128GB"), ("Screen", "6.1-inch")],
        },
        {
            "name": "iPhone 15 Pro Max",
            "description": "The ultimate iPhone with a 5x Telephoto camera, titanium frame, and unmatched battery life.",
            "price": "1199.00",
            "category": phones,
            "quantity": 50,
            "attributes": [("Color", "Blue Titanium"), ("Storage", "256GB"), ("Screen", "6.7-inch")],
        },
        {
            "name": "Samsung Galaxy S24 Ultra",
            "description": "Galaxy AI powerhouse featuring titanium frame, built-in S Pen, and 200MP camera system.",
            "price": "1299.00",
            "category": phones,
            "quantity": 40,
            "attributes": [("Color", "Titanium Gray"), ("Storage", "512GB"), ("RAM", "12GB")],
        },
        {
            "name": "Google Pixel 8 Pro",
            "description": "Google Tensor G3 chip, best-in-class computational photography, and all-day battery life.",
            "price": "999.00",
            "category": phones,
            "quantity": 45,
            "attributes": [("Color", "Bay Blue"), ("Storage", "128GB"), ("Camera", "50MP Triple")],
        },
        {
            "name": "OnePlus 12",
            "description": "Snapdragon 8 Gen 3 flagship with 5400mAh battery, 100W SUPERVOOC charging, and 4th Gen Hasselblad camera.",
            "price": "799.00",
            "category": phones,
            "quantity": 55,
            "attributes": [("Color", "Silky Black"), ("Storage", "256GB"), ("RAM", "12GB")],
        },

        # ==========================================================
        # ELECTRONICS - LAPTOPS (5)
        # ==========================================================
        {
            "name": "MacBook Air M3 (13-inch)",
            "description": "Incredibly thin and fast laptop with the M3 chip, up to 18 hours of battery, and Liquid Retina display.",
            "price": "1099.00",
            "category": laptops,
            "quantity": 65,
            "attributes": [("Color", "Midnight"), ("Storage", "256GB SSD"), ("Memory", "8GB")],
        },
        {
            "name": "MacBook Pro 16-inch M3 Max",
            "description": "The ultimate laptop for professionals. Desktop-class performance in a portable chassis.",
            "price": "3499.00",
            "category": laptops,
            "quantity": 15,
            "attributes": [("Color", "Space Black"), ("Storage", "1TB SSD"), ("Memory", "36GB Unified")],
        },
        {
            "name": "Dell XPS 15",
            "description": "Stunning 15.6-inch OLED InfinityEdge display with 13th Gen Intel Core i7 and RTX graphics.",
            "price": "1899.00",
            "category": laptops,
            "quantity": 30,
            "attributes": [("Processor", "Intel Core i7-13700H"), ("RAM", "16GB"), ("Storage", "512GB SSD")],
        },
        {
            "name": "ThinkPad X1 Carbon Gen 11",
            "description": "Ultralight enterprise flagship laptop engineered with carbon fiber and legendary keyboard ergonomics.",
            "price": "1699.00",
            "category": laptops,
            "quantity": 25,
            "attributes": [("Processor", "Intel Core i7"), ("Display", "14-inch 2.8K OLED"), ("Weight", "1.12 kg")],
        },
        {
            "name": "ASUS ROG Zephyrus G14",
            "description": "Ultraportable gaming laptop with AMD Ryzen 9, NVIDIA RTX 4070, and brilliant ROG Nebula OLED display.",
            "price": "1799.00",
            "category": laptops,
            "quantity": 20,
            "attributes": [("GPU", "RTX 4070"), ("Processor", "AMD Ryzen 9"), ("RAM", "32GB")],
        },

        # ==========================================================
        # ELECTRONICS - TABLETS (3)
        # ==========================================================
        {
            "name": "iPad 11th Gen",
            "description": "All-screen design with 10.9-inch Liquid Retina display, A15 Bionic chip, and USB-C connectivity.",
            "price": "499.00",
            "category": tablets,
            "quantity": 50,
            "attributes": [("Color", "Silver"), ("Storage", "128GB"), ("Connectivity", "Wi-Fi")],
        },
        {
            "name": "iPad 9th Gen",
            "description": "Classic 10.2-inch Retina display with True Tone, A13 Bionic chip, and Apple Pencil support.",
            "price": "329.00",
            "category": tablets,
            "quantity": 60,
            "attributes": [("Color", "Space Gray"), ("Storage", "64GB"), ("Touch ID", "Yes")],
        },
        {
            "name": "Samsung Galaxy Tab S10",
            "description": "Premium Android tablet with Dynamic AMOLED 2X display, S Pen included, and IP68 water resistance.",
            "price": "799.00",
            "category": tablets,
            "quantity": 35,
            "attributes": [("Color", "Moonstone Gray"), ("Storage", "256GB"), ("Pen", "Included")],
        },

        # ==========================================================
        # ELECTRONICS - AUDIO (4)
        # ==========================================================
        {
            "name": "AirPods Pro (2nd Generation)",
            "description": "Active Noise Cancellation, Transparency mode, Personalized Spatial Audio, and USB-C MagSafe case.",
            "price": "249.00",
            "category": audio,
            "quantity": 120,
            "attributes": [("Connection", "Bluetooth 5.3"), ("Chip", "Apple H2"), ("Battery Life", "Up to 30 hours")],
        },
        {
            "name": "Sony WH-1000XM5",
            "description": "Industry-leading noise cancelling headphones with two processors, 8 microphones, and 30-hour battery.",
            "price": "399.00",
            "category": audio,
            "quantity": 50,
            "attributes": [("Color", "Silver"), ("Battery Life", "30 Hours"), ("Driver Unit", "30mm")],
        },
        {
            "name": "Bose QuietComfort 45",
            "description": "Iconic quiet, lightweight comfort, and proprietary acoustic technology for deep, clear sound.",
            "price": "329.00",
            "category": audio,
            "quantity": 40,
            "attributes": [("Color", "Triple Black"), ("Battery", "24 Hours"), ("Noise Cancelling", "Active")],
        },
        {
            "name": "JBL Flip 6 Bluetooth Speaker",
            "description": "Bold sound for every adventure. 2-way speaker system, IP67 waterproof and dustproof, 12 hours playtime.",
            "price": "129.00",
            "category": audio,
            "quantity": 85,
            "attributes": [("Color", "Squad Green"), ("Waterproof", "IP67"), ("Battery", "12 Hours")],
        },

        # ==========================================================
        # ELECTRONICS - WEARABLES (2)
        # ==========================================================
        {
            "name": "Apple Watch Series 9",
            "description": "S9 SiP chip with double tap gesture, brighter display, on-device Siri, and advanced health sensors.",
            "price": "399.00",
            "category": wearables,
            "quantity": 70,
            "attributes": [("Case Size", "45mm"), ("Connectivity", "GPS"), ("Color", "Midnight")],
        },
        {
            "name": "Samsung Galaxy Watch 6",
            "description": "Personalized health tracking, improved sleep coaching, thinner bezel, and crystal-clear sapphire glass.",
            "price": "299.00",
            "category": wearables,
            "quantity": 55,
            "attributes": [("Case Size", "44mm"), ("Sensor", "BioActive"), ("Battery", "40 Hours")],
        },

        # ==========================================================
        # ELECTRONICS - ACCESSORIES (2)
        # ==========================================================
        {
            "name": "Logitech MX Master 3S",
            "description": "Performance wireless mouse with 8K DPI any-surface tracking, quiet clicks, and MagSpeed scrolling.",
            "price": "99.00",
            "category": accessories,
            "quantity": 110,
            "attributes": [("DPI", "8000"), ("Battery", "70 Days"), ("Connectivity", "Bluetooth / Bolt")],
        },
        {
            "name": "Keychron K2 Mechanical Keyboard",
            "description": "Compact 75% layout wireless mechanical keyboard with hot-swappable Gateron G Pro switches and Mac/Win support.",
            "price": "89.00",
            "category": accessories,
            "quantity": 75,
            "attributes": [("Switch", "Gateron Brown"), ("Backlight", "RGB"), ("Layout", "75%")],
        },

        # ==========================================================
        # CLOTHING - SHIRTS (5)
        # ==========================================================
        {
            "name": "Classic White Oxford Shirt",
            "description": "100% premium cotton button-down Oxford shirt tailored for a timeless smart-casual silhouette.",
            "price": "65.00",
            "category": shirts,
            "quantity": 150,
            "attributes": [("Size", "M"), ("Color", "White"), ("Material", "100% Cotton")],
        },
        {
            "name": "Casual Graphic Tee",
            "description": "Heavyweight vintage-washed cotton t-shirt with a contemporary minimalist chest graphic.",
            "price": "32.00",
            "category": shirts,
            "quantity": 200,
            "attributes": [("Size", "L"), ("Color", "Washed Black"), ("Material", "Organic Cotton")],
        },
        {
            "name": "Flannel Lumberjack Shirt",
            "description": "Warm brushed cotton plaid flannel shirt designed with dual chest pockets and durable stitching.",
            "price": "58.00",
            "category": shirts,
            "quantity": 90,
            "attributes": [("Size", "XL"), ("Color", "Red/Black Plaid"), ("Pattern", "Buffalo Check")],
        },
        {
            "name": "Linen Summer Button-Down Shirt",
            "description": "Breathable pure French linen short-sleeve shirt crafted for warm weather comfort.",
            "price": "49.00",
            "category": shirts,
            "quantity": 110,
            "attributes": [("Size", "L"), ("Color", "Beige"), ("Material", "100% Linen")],
        },
        {
            "name": "Merino Wool Polo Shirt",
            "description": "Ultra-fine merino wool knit polo offering natural temperature regulation and odor resistance.",
            "price": "78.00",
            "category": shirts,
            "quantity": 65,
            "attributes": [("Size", "M"), ("Color", "Navy Blue"), ("Knit", "18.5 Micron")],
        },

        # ==========================================================
        # CLOTHING - PANTS (4)
        # ==========================================================
        {
            "name": "Levi's 511 Slim Fit Jeans",
            "description": "The modern slim-fit denim icon with added stretch for all-day mobility and classic styling.",
            "price": "79.50",
            "category": pants,
            "quantity": 120,
            "attributes": [("Waist", "32"), ("Inseam", "32"), ("Wash", "Dark Indigo")],
        },
        {
            "name": "Performance Chinos",
            "description": "Wrinkle-resistant four-way stretch chinos combining office style with athletic ease.",
            "price": "88.00",
            "category": pants,
            "quantity": 85,
            "attributes": [("Waist", "34"), ("Color", "Khaki"), ("Fit", "Athletic Tapered")],
        },
        {
            "name": "Relaxed Fit Cargo Pants",
            "description": "Durable cotton-twill cargo pants with functional utility pockets and an easy relaxed fit.",
            "price": "68.00",
            "category": pants,
            "quantity": 95,
            "attributes": [("Waist", "32"), ("Color", "Olive Green"), ("Pockets", "6-Pocket")],
        },
        {
            "name": "Athletic French Terry Joggers",
            "description": "Plush French terry sweatpants with ribbed ankle cuffs and an adjustable drawstring waistband.",
            "price": "52.00",
            "category": pants,
            "quantity": 130,
            "attributes": [("Size", "M"), ("Color", "Heather Gray"), ("Fabric", "Cotton Terry")],
        },

        # ==========================================================
        # CLOTHING - SHOES (5)
        # ==========================================================
        {
            "name": "Nike Air Zoom Pegasus 40",
            "description": "The reliable, comfortable, daily workhorse running shoe with responsive Zoom Air cushioning.",
            "price": "130.00",
            "category": shoes,
            "quantity": 70,
            "attributes": [("Size", "10.5"), ("Color", "White/Black"), ("Terrain", "Road Running")],
        },
        {
            "name": "Classic Leather Oxford Shoes",
            "description": "Handcrafted full-grain Italian leather dress shoes with Goodyear welted leather soles.",
            "price": "195.00",
            "category": shoes,
            "quantity": 40,
            "attributes": [("Size", "10"), ("Color", "Cognac Brown"), ("Sole", "Leather")],
        },
        {
            "name": "Vans Old Skool",
            "description": "The legendary skate shoe with durable canvas and suede uppers and signature waffle outsoles.",
            "price": "70.00",
            "category": shoes,
            "quantity": 140,
            "attributes": [("Size", "9.5"), ("Color", "Black/White"), ("Type", "Skate Sneaker")],
        },
        {
            "name": "Adidas Ultraboost Light",
            "description": "Lightest Boost cushioning yet for epic energy return across short or long-distance runs.",
            "price": "190.00",
            "category": shoes,
            "quantity": 60,
            "attributes": [("Size", "11"), ("Color", "Core Black"), ("Cushion", "Boost Light")],
        },
        {
            "name": "Chelsea Leather Boots",
            "description": "Sleek pull-on leather Chelsea boots with elastic side gussets and weather-resistant outsoles.",
            "price": "165.00",
            "category": shoes,
            "quantity": 45,
            "attributes": [("Size", "10.5"), ("Color", "Dark Brown"), ("Leather", "Full Grain")],
        },

        # ==========================================================
        # CLOTHING - OUTERWEAR (2)
        # ==========================================================
        {
            "name": "Classic Denim Jacket",
            "description": "Heavyweight 14oz rigid denim trucker jacket with button-flap chest pockets and brass hardware.",
            "price": "98.00",
            "category": outerwear,
            "quantity": 65,
            "attributes": [("Size", "L"), ("Color", "Washed Medium Blue"), ("Hardware", "Antique Brass")],
        },
        {
            "name": "Insulated Down Puffer Jacket",
            "description": "700-fill power responsibly-sourced down jacket with water-repellent shell for cold winter days.",
            "price": "180.00",
            "category": outerwear,
            "quantity": 50,
            "attributes": [("Size", "M"), ("Color", "Matte Black"), ("Insulation", "700 Fill Down")],
        },

        # ==========================================================
        # HOME & GARDEN - FURNITURE (4)
        # ==========================================================
        {
            "name": "Herman Miller Aeron Chair",
            "description": "The gold standard of ergonomic office seating with breathable Pellicle mesh and PostureFit SL.",
            "price": "1295.00",
            "category": furniture,
            "quantity": 25,
            "attributes": [("Size", "Size B (Medium)"), ("Color", "Graphite"), ("Armrests", "Fully Adjustable")],
        },
        {
            "name": "Mid-Century Modern Velvet Sofa",
            "description": "Three-seater tailored sofa in emerald velvet with solid walnut tapered legs and bolster pillows.",
            "price": "899.00",
            "category": furniture,
            "quantity": 12,
            "attributes": [("Color", "Emerald Green"), ("Seating Capacity", "3 People"), ("Frame", "Solid Wood")],
        },
        {
            "name": "Solid Oak Minimalist Coffee Table",
            "description": "Scandi-inspired solid white oak coffee table with softened rounded edges and durable clear matte finish.",
            "price": "249.00",
            "category": furniture,
            "quantity": 20,
            "attributes": [("Wood", "White Oak"), ("Dimensions", "48 x 22 in"), ("Finish", "Matte Poly")],
        },
        {
            "name": "Ergonomic Electric Standing Desk",
            "description": "Dual-motor motorized height adjustable standing desk with memory presets and anti-collision sensor.",
            "price": "429.00",
            "category": furniture,
            "quantity": 30,
            "attributes": [("Top Size", "55 x 28 in"), ("Motors", "Dual Motor"), ("Range", "28 - 48 in")],
        },

        # ==========================================================
        # HOME & GARDEN - DECOR (3)
        # ==========================================================
        {
            "name": "Ceramic Table Lamp",
            "description": "Warm, ambient lighting for your bedside or living room table.",
            "price": "75.00",
            "category": decor,
            "quantity": 50,
            "attributes": [("Base", "Stoneware"), ("Shade", "Linen"), ("Height", "18-inch")],
        },
        {
            "name": "Geometric Area Rug",
            "description": "Plush low-shed area rug with modern abstract patterns to elevate living spaces.",
            "price": "180.00",
            "category": decor,
            "quantity": 35,
            "attributes": [("Dimensions", "5x7 ft"), ("Material", "Polypropylene"), ("Color", "Ivory/Grey")],
        },
        {
            "name": "Nordic Wall Clock",
            "description": "Silent non-ticking minimalist wall clock with natural wooden frame and clean typographic face.",
            "price": "45.00",
            "category": decor,
            "quantity": 80,
            "attributes": [("Diameter", "12-inch"), ("Movement", "Silent Quartz"), ("Frame", "Natural Birch")],
        },

        # ==========================================================
        # HOME & GARDEN - KITCHEN (3)
        # ==========================================================
        {
            "name": "Breville Barista Express",
            "description": "All-in-one espresso machine with integrated precision conical burr grinder and steam wand.",
            "price": "699.95",
            "category": kitchen,
            "quantity": 25,
            "attributes": [("Pressure", "15 Bar Italian Pump"), ("Material", "Brushed Stainless Steel")],
        },
        {
            "name": "Le Creuset Dutch Oven",
            "description": "Enameled cast iron round Dutch oven renowned for superior heat retention and distribution.",
            "price": "420.00",
            "category": kitchen,
            "quantity": 30,
            "attributes": [("Capacity", "5.5 Qt"), ("Color", "Cerise Red"), ("Material", "Enameled Cast Iron")],
        },
        {
            "name": "Vitamix 5200 Professional Blender",
            "description": "Commercial-grade variable speed blender built to process whole fruits, smoothies, soups, and nut butters.",
            "price": "449.00",
            "category": kitchen,
            "quantity": 35,
            "attributes": [("Container", "64 oz"), ("Motor", "2.0 Peak HP"), ("Blades", "Laser-Cut Stainless Steel")],
        },

        # ==========================================================
        # SPORTS & FITNESS (1)
        # ==========================================================
        {
            "name": "Adjustable Dumbbell Set",
            "description": "Space-saving dumbbell set that replaces 15 individual weights with a quick-turn dial system.",
            "price": "399.00",
            "category": fitness,
            "quantity": 40,
            "attributes": [("Max Weight", "52.5 lbs"), ("Increments", "2.5 - 5 lbs"), ("Quantity", "Pair")],
        }
    ]

    # Curated, authentic Cloudinary images for all 50 products
    PRODUCT_CLOUDINARY_MAP = {
        # Smartphones
        "iPhone 15": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795631079/Screenshot_2026-11-25_235204_pgiti5.png",
        "iPhone 15 Plus": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795631079/Screenshot_2026-11-25_235327_y7fdi8.png",
        "iPhone 15 Pro": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795631080/Screenshot_2026-11-25_235402_sxoier.png",
        "iPhone 15 Pro Max": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1772357920/attachments/iphone_lsu3k2.webp",
        "Samsung Galaxy S24 Ultra": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1771327177/attachments/download_jxyhk4.jpg",
        "Google Pixel 8 Pro": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547813/attachments/verified_google_pixel_8_pro.jpg",
        "OnePlus 12": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712498/attachments/verified_oneplus_12.jpg",

        # Laptops
        "MacBook Air M3 (13-inch)": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1771612550/attachments/kari-shea-1SAnrIxw5OY-unsplash_ezz86l.jpg",
        "MacBook Pro 16-inch M3 Max": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1771327851/attachments/download_1_zs7izo.jpg",
        "Dell XPS 15": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1771612666/attachments/dell-8pb7Hq539Zw-unsplash_ybpi7e.jpg",
        "ThinkPad X1 Carbon Gen 11": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547814/attachments/verified_thinkpad_x1_carbon_gen_11.jpg",
        "ASUS ROG Zephyrus G14": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712499/attachments/verified_asus_rog_zephyrus_g14.jpg",

        # Tablets
        "iPad 11th Gen": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1772429611/attachments/11thGenIpad_gx7aal.webp",
        "iPad 9th Gen": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1772428417/attachments/IPAD_irnlmo.jpg",
        "Samsung Galaxy Tab S10": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1772288294/attachments/galaxy_tab_wm3mrc.jpg",

        # Audio
        "AirPods Pro (2nd Generation)": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547814/attachments/verified_airpods_pro_2nd_generation.jpg",
        "Sony WH-1000XM5": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547816/attachments/verified_sony_wh_1000xm5.jpg",
        "Bose QuietComfort 45": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712500/attachments/verified_bose_qc45.jpg",
        "JBL Flip 6 Bluetooth Speaker": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712500/attachments/verified_jbl_flip_6.jpg",

        # Wearables
        "Apple Watch Series 9": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712457/attachments/verified_apple_watch_series_9.jpg",
        "Samsung Galaxy Watch 6": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712501/attachments/verified_galaxy_watch_6.jpg",

        # Accessories
        "Logitech MX Master 3S": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712502/attachments/verified_logitech_mx_master_3s.jpg",
        "Keychron K2 Mechanical Keyboard": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712503/attachments/verified_keychron_k2.jpg",

        # Shirts
        "Classic White Oxford Shirt": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547818/attachments/verified_classic_white_oxford_shirt.jpg",
        "Casual Graphic Tee": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547819/attachments/verified_casual_graphic_tee.jpg",
        "Flannel Lumberjack Shirt": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547820/attachments/verified_flannel_lumberjack_shirt.jpg",
        "Linen Summer Button-Down Shirt": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712503/attachments/verified_linen_summer_shirt.jpg",
        "Merino Wool Polo Shirt": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712526/attachments/verified_merino_wool_polo.jpg",

        # Pants
        "Levi's 511 Slim Fit Jeans": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547821/attachments/verified_levis_511_slim_fit_jeans.jpg",
        "Performance Chinos": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547823/attachments/verified_performance_chinos.jpg",
        "Relaxed Fit Cargo Pants": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712505/attachments/verified_relaxed_cargo_pants.jpg",
        "Athletic French Terry Joggers": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712505/attachments/verified_french_terry_joggers.jpg",

        # Shoes
        "Nike Air Zoom Pegasus 40": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547823/attachments/verified_nike_air_zoom_pegasus_40.jpg",
        "Classic Leather Oxford Shoes": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547824/attachments/verified_classic_leather_oxford_shoes.jpg",
        "Vans Old Skool": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547825/attachments/verified_vans_old_skool.jpg",
        "Adidas Ultraboost Light": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795714233/attachments/verified_adidas_ultraboost.jpg",
        "Chelsea Leather Boots": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712507/attachments/verified_chelsea_leather_boots.jpg",

        # Outerwear
        "Classic Denim Jacket": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712508/attachments/verified_classic_denim_jacket.jpg",
        "Insulated Down Puffer Jacket": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712509/attachments/verified_down_puffer_jacket.jpg",

        # Furniture
        "Herman Miller Aeron Chair": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547826/attachments/verified_herman_miller_aeron_chair.jpg",
        "Mid-Century Modern Velvet Sofa": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547827/attachments/verified_mid_century_modern_velvet_sofa.jpg",
        "Solid Oak Minimalist Coffee Table": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712510/attachments/verified_oak_coffee_table.jpg",
        "Ergonomic Electric Standing Desk": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712510/attachments/verified_electric_standing_desk.jpg",

        # Decor
        "Ceramic Table Lamp": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547828/attachments/verified_ceramic_table_lamp.jpg",
        "Geometric Area Rug": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547829/attachments/verified_geometric_area_rug.jpg",
        "Nordic Wall Clock": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712511/attachments/verified_nordic_wall_clock.jpg",

        # Kitchen
        "Breville Barista Express": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547829/attachments/verified_breville_barista_express.jpg",
        "Le Creuset Dutch Oven": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547831/attachments/verified_le_creuset_dutch_oven.jpg",
        "Vitamix 5200 Professional Blender": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795712512/attachments/verified_vitamix_5200_blender.jpg",

        # Fitness
        "Adjustable Dumbbell Set": "https://res.cloudinary.com/dqfyoanmo/image/upload/v1795547832/attachments/verified_adjustable_dumbbell_set.jpg",
    }

    logger.info(f"Creating {len(products_data)} Products and attaching Cloudinary images...")
    
    for index, p_data in enumerate(products_data):
        logger.info(f"[{index + 1}/{len(products_data)}] Processing: {p_data['name']}")
        try:
            # 1. Create Product
            product = Product.objects.create(
                name=p_data["name"],
                description=p_data["description"],
                price=Decimal(p_data["price"]),
                category_id=p_data["category"],
                quantity=p_data["quantity"],
                is_featured=True
            )

            # 2. Add Attributes
            for attr_name, attr_value in p_data["attributes"]:
                ProductAttribute.objects.create(
                    product_id=product,
                    name=attr_name,
                    value=attr_value
                )

            # 3. Attach Cloudinary Image
            direct_url = PRODUCT_CLOUDINARY_MAP.get(product.name)
            if direct_url:
                clean_filename = direct_url.split("/")[-1]
                # extract public path after /upload/
                if "/upload/" in direct_url:
                    cloudinary_path = direct_url.split("/upload/")[-1].split("/", 1)[-1]
                else:
                    cloudinary_path = direct_url
                
                attachment = Attachment.objects.create(
                    related_type=Attachment.AttachmentRelatedType.PRODUCT,
                    related_id=product.product_id,
                    file=cloudinary_path,
                    file_name=clean_filename,
                    original_name=clean_filename,
                    file_type="image/png" if direct_url.endswith(".png") else ("image/webp" if direct_url.endswith(".webp") else "image/jpeg"),
                    url=direct_url,
                    display_order=0
                )
                logger.info(f"Attached image for {product.name}: {clean_filename}")

        except Exception as e:
            logger.error(f"Failed to create {p_data['name']}: {e}")

    logger.info(f"Seed complete! Successfully added {len(products_data)} products with verified Cloudinary images!")

if __name__ == "__main__":
    run()
