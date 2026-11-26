import os
import uuid
from django.db import models
from pgvector.django import VectorField

class Category(models.Model):
    category_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    parent_id = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='subcategories')
    description = models.TextField(blank=True, null=True)
    theme_config = models.JSONField(default=dict, blank=True)

    class Meta:
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name

class Product(models.Model):
    product_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    category_id = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='products')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.IntegerField(default=0)
    
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    
    # 384 is the dimension for sentence-transformers/all-MiniLM-L6-v2 (local CPU)
    embedding = VectorField(dimensions=384, null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        """
        Auto-generate the HuggingFace CPU embedding upon saving the product.
        """
        # Save first if it's a new object so it gets an ID (required for ManyToMany or attributes)
        is_new = self._state.adding
        if is_new:
            super().save(*args, **kwargs)
            kwargs.pop('force_insert', None)

        # Auto-generate CPU embedding if enabled and dependencies are available
        try:
            if os.getenv("DISABLE_EMBEDDINGS") != "1":
                import importlib.util
                if importlib.util.find_spec("sentence_transformers") is not None:
                    from apps.catalog.services.embedding_service import EmbeddingService
                    embedder = EmbeddingService()
                    text_to_embed = embedder.generate_product_embedding_text(self)
                    embedding = embedder.generate_embedding(text_to_embed)
                    if embedding:
                        self.embedding = embedding
        except Exception as e:
            import logging
            logging.getLogger(__name__).debug(f"Skipping embedding for {self.name}: {e}")

        if not is_new:
            super().save(*args, **kwargs)
        elif self.embedding is not None:
            super().save(update_fields=['embedding'])

    def __str__(self):
        return self.name

class ProductAttribute(models.Model):
    attribute_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product_id = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='attributes')
    name = models.CharField(max_length=100) # e.g. "Color"
    value = models.CharField(max_length=100) # e.g. "Red"

    def __str__(self):
        return f"{self.name}: {self.value}"