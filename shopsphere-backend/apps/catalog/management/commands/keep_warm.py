import os

import requests
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Ping backend/frontend URLs to keep services warm."

    def handle(self, *args, **options):
        backend = (os.getenv("BACKEND_URL") or "http://localhost:8000").rstrip("/")
        frontend = (os.getenv("FRONTEND_URL") or "http://localhost:8080").rstrip("/")
        targets = [f"{backend}/api/health/", f"{backend}/api/catalog/products/", f"{frontend}/"]
        ok = 0
        for url in targets:
            try:
                res = requests.get(url, timeout=15)
                status = "OK" if res.ok else "WARN"
                self.stdout.write(f"{status} {res.status_code} {url}")
                if res.ok:
                    ok += 1
            except Exception as e:
                self.stdout.write(f"ERR {url} - {e}")
        self.stdout.write(self.style.SUCCESS(f"{ok}/{len(targets)} ok"))
        if ok != len(targets):
            raise SystemExit(1)
