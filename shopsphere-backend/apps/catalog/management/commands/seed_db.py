import os

from django.core.management.base import BaseCommand

from seed_catalog import run


class Command(BaseCommand):
    help = "Seed catalog data and attach seed media (Cloudinary public IDs by default when configured)."

    def add_arguments(self, parser):
        parser.add_argument("--local-media", action="store_true", help="Use BACKEND_URL/FRONTEND_URL + /seed-media/products/... URLs instead of Cloudinary.")
        parser.add_argument("--source-urls", action="store_true", help="Use original source URLs from seed-media.json.")

    def handle(self, *args, **options):
        if options["local_media"]:
            os.environ["SEED_USE_LOCAL_MEDIA"] = "1"
            os.environ["SEED_USE_CLOUDINARY_IDS"] = "0"
        if options["source_urls"]:
            os.environ["SEED_USE_CLOUDINARY_IDS"] = "0"
            os.environ["SEED_USE_LOCAL_MEDIA"] = "0"
        run()
        self.stdout.write(self.style.SUCCESS("Seed complete."))
