from django.contrib import admin
from .models import Category, Product, ProductAttribute

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "parent_id", "description")
    search_fields = ("name",)

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category_id", "price", "quantity", "is_active", "is_featured")
    list_filter = ("is_active", "is_featured", "category_id")
    search_fields = ("name", "description")

@admin.register(ProductAttribute)
class ProductAttributeAdmin(admin.ModelAdmin):
    list_display = ("name", "value", "product_id")
    search_fields = ("name", "value")
