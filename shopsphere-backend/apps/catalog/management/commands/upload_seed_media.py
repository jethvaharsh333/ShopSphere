import json
import os
from pathlib import Path

import cloudinary
import cloudinary.uploader
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Upload local seed product images to Cloudinary using stable public IDs."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Print what would be uploaded.")

    def handle(self, *args, **options):
        base_dir = Path(settings.BASE_DIR)
        repo_root = base_dir.parent
        candidates = [
            base_dir / "seed-media.json",
            base_dir / "seed_media" / "seed-media.json",
            repo_root / "scripts" / "seed-media.json",
        ]
        mapping_path = next((p for p in candidates if p.exists()), None)
        seed_dir = base_dir / "seed_media" / "products"

        if not mapping_path:
            raise CommandError(f"Seed media mapping not found. Checked: {', '.join(str(p) for p in candidates)}")

        cloud_name = os.getenv("CLOUDINARY_CLOUD_NAME") or os.getenv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME")
        api_key = os.getenv("CLOUDINARY_API_KEY")
        api_secret = os.getenv("CLOUDINARY_API_SECRET")
        if not cloud_name or not api_key or not api_secret:
            raise CommandError(
                "Missing Cloudinary env vars. Required: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET"
            )

        cloudinary.config(cloud_name=cloud_name, api_key=api_key, api_secret=api_secret, secure=True)

        with mapping_path.open("r", encoding="utf-8-sig") as f:
            items = json.load(f)

        missing = []
        for item in items:
            local_path = seed_dir / item["fileName"]
            if not local_path.exists():
                missing.append(str(local_path))
        if missing:
            raise CommandError("Missing local seed files. Run media download first.\n" + "\n".join(missing[:10]))

        self.stdout.write(f"Uploading {len(items)} seed images to Cloudinary cloud '{cloud_name}'...")
        for item in items:
            local_path = seed_dir / item["fileName"]
            public_id = item["publicId"]
            if options["dry_run"]:
                self.stdout.write(f"DRY RUN {item['name']}: {local_path} -> {public_id}")
                continue
            result = cloudinary.uploader.upload(
                str(local_path),
                public_id=public_id,
                resource_type="image",
                overwrite=True,
                invalidate=True,
            )
            self.stdout.write(self.style.SUCCESS(f"{item['name']}: {public_id} -> {result.get('secure_url')}"))

        self.stdout.write(self.style.SUCCESS("Seed media upload complete."))
