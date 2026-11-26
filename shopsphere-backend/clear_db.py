#!/usr/bin/env python
"""
ShopSphere Database Wiper / Reset Utility
==========================================
Safely and cleanly wipes or truncates all data from the database pointed to by DATABASE_URL.

Usage:
  # 1. Truncate all application data (keeps migration history intact):
  python clear_db.py

  # 2. Skip interactive confirmation prompt:
  python clear_db.py --yes
  # or:
  python clear_db.py -y

  # 3. Only clear Catalog (products, categories, attachments, attributes):
  python clear_db.py --catalog-only

  # 4. Hard reset: Drop all tables completely (requires running 'python manage.py migrate' after):
  python clear_db.py --drop-all
"""

import os
import sys
import argparse
import subprocess
from pathlib import Path
from urllib.parse import urlparse

# Set up paths
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
sys.path.insert(0, str(BASE_DIR / 'apps'))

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
    # Try finding and running inside .venv automatically
    found_venv = None
    for candidate in VENV_CANDIDATES:
        if candidate.exists():
            found_venv = candidate
            break

    if found_venv:
        # Prevent infinite loops if venv is somehow also broken
        if os.environ.get('_AUTORUN_VENV') != '1':
            os.environ['_AUTORUN_VENV'] = '1'
            sys.exit(subprocess.call([str(found_venv)] + sys.argv))
    
    print("Error: Could not import 'django' in current Python environment.")
    print(f"Current Python: {sys.executable}")
    print("\nPlease activate the project's virtual environment before running:")
    print("  cd shopsphere-backend")
    print("  .\\.venv\\Scripts\\Activate.ps1")
    print("  python clear_db.py")
    sys.exit(1)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.db import connection
from django.conf import settings

# System tables that should NEVER be wiped during a standard data flush
SYSTEM_TABLES = {
    'django_migrations',
    'spatial_ref_sys',
}

CATALOG_TABLES = [
    'catalog_productattribute',
    'catalog_product',
    'catalog_category',
    'attachments_attachment',
    'interactions_cartitem',
    'interactions_wishlist',
    'interactions_productreview',
]


def get_db_info():
    """Extract connection host and database name for display."""
    db_config = settings.DATABASES['default']
    engine = db_config.get('ENGINE', '').split('.')[-1]
    name = db_config.get('NAME', '')
    host = db_config.get('HOST', 'localhost')
    
    # If using URL in settings or env
    db_url = os.getenv('DATABASE_URL', '')
    if db_url and '@' in db_url:
        parsed = urlparse(db_url)
        host = parsed.hostname or host
        name = parsed.path.lstrip('/') or name
        
    return engine, host, name


def get_all_tables():
    """Retrieve all base table names in the public schema."""
    with connection.cursor() as cursor:
        if connection.vendor == 'postgresql':
            cursor.execute("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
                ORDER BY table_name;
            """)
            return [row[0] for row in cursor.fetchall()]
        elif connection.vendor == 'sqlite':
            cursor.execute("""
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name NOT LIKE 'sqlite_%';
            """)
            return [row[0] for row in cursor.fetchall()]
        else:
            return connection.introspection.table_names()


def count_table_rows(tables):
    """Count rows across specified tables."""
    counts = {}
    total = 0
    with connection.cursor() as cursor:
        for t in tables:
            try:
                cursor.execute(f'SELECT COUNT(*) FROM "{t}";')
                cnt = cursor.fetchone()[0]
                if cnt > 0:
                    counts[t] = cnt
                    total += cnt
            except Exception:
                pass
    return counts, total


def truncate_tables(tables_to_truncate):
    """Truncates specified tables while preserving schema and migrations."""
    if not tables_to_truncate:
        print("No matching tables found to truncate.")
        return

    with connection.cursor() as cursor:
        if connection.vendor == 'postgresql':
            # Fast, clean cascade truncate in a single SQL statement
            tables_sql = ", ".join([f'"{t}"' for t in tables_to_truncate])
            print(f"\nExecuting: TRUNCATE TABLE ... RESTART IDENTITY CASCADE;")
            cursor.execute(f"TRUNCATE TABLE {tables_sql} RESTART IDENTITY CASCADE;")
        elif connection.vendor == 'sqlite':
            cursor.execute("PRAGMA foreign_keys = OFF;")
            for t in tables_to_truncate:
                cursor.execute(f'DELETE FROM "{t}";')
                cursor.execute(f'DELETE FROM sqlite_sequence WHERE name="{t}";')
            cursor.execute("PRAGMA foreign_keys = ON;")
        else:
            for t in tables_to_truncate:
                cursor.execute(f'DELETE FROM "{t}";')


def drop_all_tables():
    """Drops the public schema completely and recreates it with pgvector extension."""
    with connection.cursor() as cursor:
        if connection.vendor == 'postgresql':
            print("\nDropping schema 'public' CASCADE...")
            cursor.execute("DROP SCHEMA public CASCADE;")
            cursor.execute("CREATE SCHEMA public;")
            cursor.execute("GRANT ALL ON SCHEMA public TO public;")
            try:
                cursor.execute("CREATE EXTENSION IF NOT EXISTS vector;")
                print("Re-enabled 'vector' extension for pgvector.")
            except Exception as e:
                print(f"Note: Could not create vector extension ({e}).")
        elif connection.vendor == 'sqlite':
            tables = get_all_tables()
            cursor.execute("PRAGMA foreign_keys = OFF;")
            for t in tables:
                cursor.execute(f'DROP TABLE IF EXISTS "{t}";')
            cursor.execute("PRAGMA foreign_keys = ON;")


def main():
    parser = argparse.ArgumentParser(
        description="ShopSphere Database Wiper - Clear data from DATABASE_URL cleanly."
    )
    parser.add_argument(
        '-y', '--yes', '--force',
        action='store_true',
        help="Skip interactive confirmation prompt and proceed immediately."
    )
    parser.add_argument(
        '--drop-all',
        action='store_true',
        help="Hard reset: Drop all tables completely (including migrations). Requires running 'python manage.py migrate' after."
    )
    parser.add_argument(
        '--catalog-only',
        action='store_true',
        help="Only delete catalog products, categories, attributes, and attachments (preserves users and orders)."
    )
    
    args = parser.parse_args()

    engine, host, db_name = get_db_info()

    print("=" * 65)
    print("        SHOPSPHERE DATABASE WIPER / RESET UTILITY        ")
    print("=" * 65)
    print(f"Database Engine:   {engine}")
    print(f"Target Host:       {host}")
    print(f"Target Database:   {db_name}")
    print(f"Mode:              {'DROP ALL TABLES' if args.drop_all else ('CATALOG ONLY' if args.catalog_only else 'TRUNCATE ALL DATA (Keep Migrations)')}")
    print("=" * 65)

    all_tables = get_all_tables()
    if not all_tables:
        print("Database is already completely empty (0 tables found).")
        return

    # Determine target tables
    if args.catalog_only:
        target_tables = [t for t in all_tables if t in CATALOG_TABLES]
    elif args.drop_all:
        target_tables = all_tables
    else:
        # Default: all tables except system migrations
        target_tables = [t for t in all_tables if t not in SYSTEM_TABLES]

    row_counts, total_rows = count_table_rows(target_tables)

    print(f"\nFound {len(target_tables)} target tables containing {total_rows} total records:")
    if row_counts:
        for t, cnt in sorted(row_counts.items(), key=lambda x: -x[1])[:10]:
            print(f"  - {t:35}: {cnt} rows")
        if len(row_counts) > 10:
            print(f"  ... and {len(row_counts) - 10} more tables with records.")
    else:
        print("  (All target tables currently have 0 rows)")

    # Confirmation safety prompt
    if not args.yes:
        print("\n" + "!" * 65)
        if args.drop_all:
            print(f"WARNING: This will DROP ALL {len(all_tables)} TABLES in '{db_name}' on '{host}'!")
            print("You will need to run 'python manage.py migrate' afterwards.")
        else:
            print(f"WARNING: This will PERMANENTLY DELETE {total_rows} records from '{db_name}' on '{host}'!")
        print("!" * 65)
        
        try:
            confirm = input("\nType 'yes' to proceed: ").strip().lower()
        except (KeyboardInterrupt, EOFError):
            print("\nAborted by user.")
            sys.exit(1)

        if confirm != 'yes':
            print("Action cancelled. No data was deleted.")
            sys.exit(0)

    # Perform deletion
    print("\nStarting deletion...")
    if args.drop_all:
        drop_all_tables()
        print("\nDone! All tables dropped successfully.")
        print("Next step: Run 'python manage.py migrate' to recreate fresh tables.")
    else:
        truncate_tables(target_tables)
        
        # Verify
        _, remaining_rows = count_table_rows(target_tables)
        print("\n" + "-" * 65)
        print(f"Success! Deleted {total_rows} records across {len(target_tables)} tables.")
        print(f"Remaining records in application tables: {remaining_rows}")
        print("Migration history (django_migrations) was preserved intact.")
        print("Your database is now clean and ready for 'python seed_catalog.py'!")
        print("-" * 65)


if __name__ == '__main__':
    main()
