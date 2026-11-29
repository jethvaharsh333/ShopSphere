from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Reset the database. By default runs Django flush (destructive)."

    def add_arguments(self, parser):
        parser.add_argument("--yes", action="store_true", help="Confirm destructive reset.")
        parser.add_argument(
            "--mode",
            choices=["flush", "catalog"],
            default="flush",
            help="flush=full DB flush; catalog=delete catalog/products/attachments only.",
        )

    def handle(self, *args, **options):
        if not options["yes"]:
            raise CommandError("Refusing to reset DB without confirmation. Re-run with --yes")

        mode = options["mode"]
        if mode == "flush":
            self.stdout.write(self.style.WARNING("Flushing entire database..."))
            call_command("flush", "--noinput")
            self.stdout.write(self.style.SUCCESS("Database flush complete."))
            return

        # catalog-only reset
        from apps.attachments.models import Attachment
        from apps.catalog.models import Category, Product, ProductAttribute

        self.stdout.write(self.style.WARNING("Resetting catalog data..."))
        deleted_attachments, _ = Attachment.objects.filter(
            related_type=Attachment.AttachmentRelatedType.PRODUCT
        ).delete()
        deleted_attrs, _ = ProductAttribute.objects.all().delete()
        deleted_products, _ = Product.objects.all().delete()
        deleted_categories, _ = Category.objects.all().delete()
        self.stdout.write(
            self.style.SUCCESS(
                f"Catalog reset complete. attachments={deleted_attachments}, attributes={deleted_attrs}, products={deleted_products}, categories={deleted_categories}"
            )
        )
