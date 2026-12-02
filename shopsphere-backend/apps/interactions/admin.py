from django.contrib import admin
from .models import Cart, CartItem, Wishlist, ProductReview

@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ("cart_id", "user", "created_at", "expires_at")
    search_fields = ("cart_id", "user__email")

@admin.register(CartItem)
class CartItemAdmin(admin.ModelAdmin):
    list_display = ("cart", "product_id", "quantity", "added_at")
    search_fields = ("cart__user__email", "product_id__name")

@admin.register(Wishlist)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ("user_id", "product_id", "added_at")
    search_fields = ("user_id__email", "product__name")

@admin.register(ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = ("product_id", "user_id", "rating", "title", "created_at")
    search_fields = ("product_id__name", "user_id__email", "title")
    list_filter = ("rating",)
