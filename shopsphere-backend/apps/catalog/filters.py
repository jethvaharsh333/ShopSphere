from django_filters import rest_framework as filters
from django.db import models
from .models import Product

class ProductFilter(filters.FilterSet):
    min_price = filters.NumberFilter(field_name="price", lookup_expr='gte')
    max_price = filters.NumberFilter(field_name="price", lookup_expr='lte')
    category = filters.UUIDFilter(method='filter_category')
    is_featured = filters.BooleanFilter(field_name="is_featured")
    is_active = filters.BooleanFilter(field_name="is_active")
    name = filters.CharFilter(lookup_expr='icontains')

    def filter_category(self, queryset, name, value):
        if not value:
            return queryset
        # Match direct category or any subcategory under this parent
        return queryset.filter(
            models.Q(category_id=value) | models.Q(category_id__parent_id=value)
        )

    class Meta:
        model = Product
        fields = ['category', 'min_price', 'max_price', 'is_featured', 'is_active']
