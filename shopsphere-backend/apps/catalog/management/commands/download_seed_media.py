import json
from pathlib import Path

import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Download seed product images from source URLs into shopsphere-backend/seed_media/products."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Re-download even if file exists.")

    def handle(self, *args, **options):
        base_dir = Path(settings.BASE_DIR)
        repo_root = base_dir.parent
        candidates = [
            base_dir / "seed-media.json",
            base_dir / "seed_media" / "seed-media.json",
            repo_root / "scripts" / "seed-media.json",
        ]
        mapping_path = next((p for p in candidates if p.exists()), None)
        if not mapping_path:
            raise CommandError(f"seed-media.json not found. Checked: {', '.join(str(p) for p in candidates)}")

        seed_dir = base_dir / "seed_media" / "products"
        seed_dir.mkdir(parents=True, exist_ok=True)

        with mapping_path.open("r", encoding="utf-8-sig") as f:
            items = json.load(f)

        ok = 0
        skipped = 0
        failed = 0
        for item in items:
            dest = seed_dir / item["fileName"]
            if dest.exists() and not options["force"]:
                skipped += 1
                self.stdout.write(f"SKIP {item['name']} -> {dest}")
                continue
            url = item.get("sourceUrl")
            if not url:
                failed += 1
                self.stdout.write(self.style.WARNING(f"MISS {item['name']}: no sourceUrl"))
                continue
            try:
                res = requests.get(url, timeout=30)
                res.raise_for_status()
                dest.write_bytes(res.content)
                ok += 1
                self.stdout.write(self.style.SUCCESS(f"OK {item['name']} ({len(res.content)} bytes) -> {dest}"))
            except Exception as e:
                failed += 1
                self.stdout.write(self.style.ERROR(f"ERR {item['name']}: {e}"))

        self.stdout.write(self.style.SUCCESS(f"Done. downloaded={ok} skipped={skipped} failed={failed}"))
        if failed:
            raise SystemExit(1)
