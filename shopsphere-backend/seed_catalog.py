import os
import django
import urllib.request
from django.core.files.base import ContentFile
from decimal import Decimal
import logging
import time

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.catalog.models import Category, Product, ProductAttribute
from apps.attachments.models import Attachment
from apps.catalog.services.embedding_service import EmbeddingService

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
    logger.info("Starting comprehensive database seed for Catalog...")

    # Clear existing data safely
    logger.info("Clearing existing Catalog data...")
    Attachment.objects.filter(related_type=Attachment.AttachmentRelatedType.PRODUCT).delete()
    ProductAttribute.objects.all().delete()
    Product.objects.all().delete()
    Category.objects.all().delete()

    # Create Categories
    logger.info("Creating Parent Categories...")
    electronics = Category.objects.create(name="Electronics", description="Gadgets and electronic devices")
    clothing = Category.objects.create(name="Clothing", description="Apparel for men and women")
    home = Category.objects.create(name="Home & Garden", description="Everything for your home")
    sports = Category.objects.create(name="Sports", description="Sporting goods and equipment")

    # Subcategories
    logger.info("Creating Subcategories...")
    phones = Category.objects.create(name="Smartphones", parent_id=electronics)
    laptops = Category.objects.create(name="Laptops", parent_id=electronics)
    audio = Category.objects.create(name="Audio", parent_id=electronics)
    
    shirts = Category.objects.create(name="Shirts", parent_id=clothing)
    pants = Category.objects.create(name="Pants", parent_id=clothing)
    shoes = Category.objects.create(name="Shoes", parent_id=clothing)
    
    furniture = Category.objects.create(name="Furniture", parent_id=home)
    decor = Category.objects.create(name="Decor", parent_id=home)
    kitchen = Category.objects.create(name="Kitchen", parent_id=home)

    fitness = Category.objects.create(name="Fitness", parent_id=sports)

    # 25+ Sample Products
    products_data = [
        # --- iPHONE 15 SERIES ---
        {
            "name": "iPhone 15",
            "description": "The standard iPhone 15 with Dynamic Island, 48MP Main camera, and USB-C.",
            "price": "799.00",
            "category": phones,
            "quantity": 100,
            "attributes": [("Color", "Blue"), ("Storage", "128GB"), ("Screen", "6.1-inch")],
            "image_keyword": "iphone"
        },
        {
            "name": "iPhone 15 Plus",
            "description": "The iPhone 15 with a larger display and exceptional battery life.",
            "price": "899.00",
            "category": phones,
            "quantity": 80,
            "attributes": [("Color", "Pink"), ("Storage", "256GB"), ("Screen", "6.7-inch")],
            "image_keyword": "iphone"
        },
        {
            "name": "iPhone 15 Pro",
            "description": "Pro-level performance with a lightweight aerospace-grade titanium design and A17 Pro chip.",
            "price": "999.00",
            "category": phones,
            "quantity": 60,
            "attributes": [("Color", "Natural Titanium"), ("Storage", "256GB"), ("Screen", "6.1-inch")],
            "image_keyword": "iphone,pro"
        },
        {
            "name": "iPhone 15 Pro Max",
            "description": "The ultimate iPhone experience with maximum screen and a revolutionary 5x telephoto zoom.",
            "price": "1199.00",
            "category": phones,
            "quantity": 50,
            "attributes": [("Color", "Black Titanium"), ("Storage", "512GB"), ("Screen", "6.7-inch")],
            "image_keyword": "iphone,promax"
        },
        
        # --- OTHER PHONES ---
        {
            "name": "Samsung Galaxy S24 Ultra",
            "description": "The ultimate Android experience with S-Pen, AI capabilities, and a 200MP camera.",
            "price": "1299.99",
            "category": phones,
            "quantity": 40,
            "attributes": [("Color", "Titanium Gray"), ("Storage", "512GB")],
            "image_keyword": "samsung,smartphone"
        },
        {
            "name": "Google Pixel 8 Pro",
            "description": "Incredible AI photography, powerful Tensor G3 chip, and stunning display.",
            "price": "999.00",
            "category": phones,
            "quantity": 45,
            "attributes": [("Color", "Obsidian"), ("Storage", "256GB")],
            "image_keyword": "pixel,smartphone"
        },

        # --- LAPTOPS ---
        {
            "name": "MacBook Air M3 (13-inch)",
            "description": "Super light, incredibly thin, and powered by the lightning-fast M3 chip.",
            "price": "1099.00",
            "category": laptops,
            "quantity": 65,
            "attributes": [("Color", "Midnight"), ("Memory", "8GB"), ("Storage", "256GB")],
            "image_keyword": "macbook"
        },
        {
            "name": "MacBook Pro 16-inch M3 Max",
            "description": "The ultimate laptop for professionals. Desktop-class performance in a portable chassis.",
            "price": "3499.00",
            "category": laptops,
            "quantity": 15,
            "attributes": [("Color", "Space Black"), ("Memory", "36GB"), ("Storage", "1TB")],
            "image_keyword": "macbook,pro"
        },
        {
            "name": "Dell XPS 15",
            "description": "Premium Windows laptop with 4K OLED display and RTX graphics.",
            "price": "1899.50",
            "category": laptops,
            "quantity": 25,
            "attributes": [("Color", "Platinum Silver"), ("Processor", "Intel Core i7")],
            "image_keyword": "dell,laptop"
        },
        {
            "name": "ThinkPad X1 Carbon Gen 11",
            "description": "Legendary keyboard and durability built for the hardcore business professional.",
            "price": "1699.00",
            "category": laptops,
            "quantity": 20,
            "attributes": [("Color", "Black"), ("Processor", "Intel Core i7")],
            "image_keyword": "thinkpad"
        },

        # --- AUDIO ---
        {
            "name": "AirPods Pro (2nd Generation)",
            "description": "Active noise cancellation for immersive sound and transparency mode.",
            "price": "249.00",
            "category": audio,
            "quantity": 150,
            "attributes": [("Color", "White"), ("Type", "In-Ear Wireless")],
            "image_keyword": "earbuds"
        },
        {
            "name": "Sony WH-1000XM5",
            "description": "Industry leading noise canceling over-ear headphones.",
            "price": "399.00",
            "category": audio,
            "quantity": 80,
            "attributes": [("Color", "Silver"), ("Type", "Over-Ear")],
            "image_keyword": "headphones"
        },

        # --- SHIRTS ---
        {
            "name": "Classic White Oxford Shirt",
            "description": "A staple for any wardrobe, versatile for both casual and formal occasions.",
            "price": "45.00",
            "category": shirts,
            "quantity": 200,
            "attributes": [("Color", "White"), ("Size", "L"), ("Material", "Cotton")],
            "image_keyword": "oxford,shirt"
        },
        {
            "name": "Casual Graphic Tee",
            "description": "Vintage look graphic t-shirt perfect for a relaxed weekend.",
            "price": "25.00",
            "category": shirts,
            "quantity": 300,
            "attributes": [("Color", "Black"), ("Size", "M"), ("Material", "Cotton Blend")],
            "image_keyword": "tshirt"
        },
        {
            "name": "Flannel Lumberjack Shirt",
            "description": "Warm, rugged, and stylish flannel shirt.",
            "price": "55.00",
            "category": shirts,
            "quantity": 120,
            "attributes": [("Color", "Red/Black Plaid"), ("Size", "XL")],
            "image_keyword": "flannel,shirt"
        },

        # --- PANTS ---
        {
            "name": "Levi's 511 Slim Fit Jeans",
            "description": "Modern slim fit with added stretch for comfort.",
            "price": "69.50",
            "category": pants,
            "quantity": 150,
            "attributes": [("Color", "Dark Wash"), ("Size", "32x32")],
            "image_keyword": "jeans"
        },
        {
            "name": "Performance Chinos",
            "description": "Wrinkle-resistant chinos perfect for the office or the golf course.",
            "price": "50.00",
            "category": pants,
            "quantity": 130,
            "attributes": [("Color", "Khaki"), ("Size", "34x30")],
            "image_keyword": "chinos"
        },

        # --- SHOES ---
        {
            "name": "Nike Air Zoom Pegasus 40",
            "description": "The reliable, comfortable, daily workhorse running shoe.",
            "price": "130.00",
            "category": shoes,
            "quantity": 90,
            "attributes": [("Color", "Black/White"), ("Size", "10 US")],
            "image_keyword": "running,shoes"
        },
        {
            "name": "Classic Leather Oxford Shoes",
            "description": "Elegant formal shoes handcrafted with premium leather.",
            "price": "150.00",
            "category": shoes,
            "quantity": 60,
            "attributes": [("Color", "Brown"), ("Size", "9 US")],
            "image_keyword": "leather,shoes"
        },
        {
            "name": "Vans Old Skool",
            "description": "The classic skate shoe that goes with everything.",
            "price": "70.00",
            "category": shoes,
            "quantity": 110,
            "attributes": [("Color", "Black/White"), ("Size", "11 US")],
            "image_keyword": "vans,sneakers"
        },

        # --- FURNITURE ---
        {
            "name": "Herman Miller Aeron Chair",
            "description": "The benchmark for ergonomic office seating.",
            "price": "1299.00",
            "category": furniture,
            "quantity": 30,
            "attributes": [("Color", "Graphite"), ("Material", "Pellicle Mesh")],
            "image_keyword": "office,chair"
        },
        {
            "name": "Mid-Century Modern Velvet Sofa",
            "description": "A stylish, tufted 3-seater sofa that anchors any living room.",
            "price": "899.00",
            "category": furniture,
            "quantity": 15,
            "attributes": [("Color", "Emerald Green"), ("Material", "Velvet")],
            "image_keyword": "sofa"
        },

        # --- DECOR ---
        {
            "name": "Ceramic Table Lamp",
            "description": "Warm, ambient lighting for your bedside or living room table.",
            "price": "75.00",
            "category": decor,
            "quantity": 50,
            "attributes": [("Color", "White"), ("Style", "Modern")],
            "image_keyword": "lamp"
        },
        {
            "name": "Geometric Area Rug",
            "description": "Soft and stylish rug that brings color to a modern space.",
            "price": "150.00",
            "category": decor,
            "quantity": 40,
            "attributes": [("Size", "5x8 ft"), ("Pattern", "Geometric")],
            "image_keyword": "rug"
        },

        # --- KITCHEN ---
        {
            "name": "Breville Barista Express",
            "description": "Create third-wave specialty coffee at home from bean to espresso.",
            "price": "749.95",
            "category": kitchen,
            "quantity": 22,
            "attributes": [("Color", "Brushed Stainless Steel")],
            "image_keyword": "espresso,machine"
        },
        {
            "name": "Le Creuset Dutch Oven",
            "description": "Iconic enameled cast iron round wide oven.",
            "price": "390.00",
            "category": kitchen,
            "quantity": 35,
            "attributes": [("Color", "Flame Orange"), ("Capacity", "5.5 Qt")],
            "image_keyword": "dutch,oven"
        },

        # --- FITNESS ---
        {
            "name": "Adjustable Dumbbell Set",
            "description": "Space-saving dumbbell set that replaces 15 individual weights.",
            "price": "399.00",
            "category": fitness,
            "quantity": 40,
            "attributes": [("Max Weight", "52.5 lbs")],
            "image_keyword": "dumbbell"
        }
    ]

    try:
        embedder = EmbeddingService()
    except Exception as e:
        logger.warning(f"Could not initialize EmbeddingService: {e}. Embeddings will be skipped.")
        embedder = None

    logger.info(f"Creating {len(products_data)} Products and generating images/embeddings...")
    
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

            # 3. Handle Cloudinary Image via ContentFile
            # We use Unsplash Source which provides a random image based on a keyword.
            image_url = f"https://loremflickr.com/600/600/{p_data['image_keyword']}"
            img_data = download_image(image_url)
            
            if img_data:
                # This automatically uploads the file to Cloudinary because of the STORAGES config in settings.py!
                clean_filename = f"{product.name.replace(' ', '_').replace('/', '_').lower()}_{index}.jpg"
                
                attachment = Attachment(
                    related_type=Attachment.AttachmentRelatedType.PRODUCT,
                    related_id=product.product_id,
                    file_name=clean_filename,
                    original_name=clean_filename,
                    file_type="image/jpeg"
                )
                
                # Cloudinary uploads it instantly upon save
                attachment.file.save(clean_filename, ContentFile(img_data), save=True)
                
                # The Cloudinary storage adapter exposes '.url' on the file object after save
                if attachment.file and hasattr(attachment.file, 'url'):
                    attachment.url = attachment.file.url
                    # Explicit hit to save the updated URL locally
                    attachment.save()
            else:
                logger.warning(f"Failed to fetch image for {product.name}")

            # 4. Generate AI Embedding
            if embedder:
                text_to_embed = embedder.generate_product_embedding_text(product)
                try:
                    embedding = embedder.generate_embedding(text_to_embed)
                    if embedding:
                        product.embedding = embedding
                        product.save()
                except Exception as embed_err:
                    pass
            
            # Don't hit lorempixel rate limits too hard
            time.sleep(1)

        except Exception as e:
            logger.error(f"Failed to create {p_data['name']}: {e}")

    logger.info("Seed complete! Added 27 amazing products!")

if __name__ == "__main__":
    run()
