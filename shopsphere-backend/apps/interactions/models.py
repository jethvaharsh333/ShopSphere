from django.db import models
import uuid
from django.conf import settings
from apps.catalog.models import Product

class Cart(models.Model):
    cart_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart',
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)

    @property
    def is_guest(self):
        return self.user_id is None

    @property
    def is_expired(self):
        from django.utils import timezone

        return self.expires_at is not None and self.expires_at <= timezone.now()

    def __str__(self):
        owner = self.user.email if self.user_id else f"guest {self.cart_id}"
        return f"Cart {owner}"

class CartItem(models.Model):
    cart_item_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product_id = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('cart', 'product_id') # Prevent duplicate rows for same product

    @property
    def total_price(self):
        return self.quantity * self.product_id.price

    def __str__(self):
        owner = self.cart.user.email if self.cart.user_id else f"guest {self.cart_id}"
        return f"{owner} - {self.product_id.name} ({self.quantity})"

class Wishlist(models.Model):
    wishlist_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user_id = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='wishlist')
    product_id = models.ForeignKey(Product, on_delete=models.CASCADE)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user_id', 'product_id') # Item can't be in wishlist twice

class ProductReview(models.Model):
    review_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    product_id = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    user_id = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='reviews')
    rating = models.PositiveSmallIntegerField() # 1 to 5
    title = models.CharField(max_length=200, blank=True)
    comment = models.TextField(blank=True)
    moderation_status = models.CharField(
        max_length=20,
        choices=[
            ('pending', 'Pending Moderation'),
            ('approved', 'Approved'),
            ('rejected', 'Rejected')
        ],
        default='approved',
        db_index=True
    )
    moderation_notes = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('product_id', 'user_id') # One review per product per user

    def clean(self):
        if not (1 <= self.rating <= 5):
            raise ValueError("Rating must be between 1 and 5")