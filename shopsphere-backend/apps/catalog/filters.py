from django_filters import rest_framework as filters
from .models import Product

class ProductFilter(filters.FilterSet):
    min_price = filters.NumberFilter(field_name="price", lookup_expr='gte')
    #  When ?min_price=100 comes in, it adds: WHERE price >= 100 in query

    max_price = filters.NumberFilter(field_name="price", lookup_expr='lte')
    category = filters.UUIDFilter(field_name="category_id__category_id")
    is_featured = filters.BooleanFilter(field_name="is_featured")
    is_active = filters.BooleanFilter(field_name="is_active")
    
    # Text search is handled by SearchFilter in views.py, but we can add specific field filters if needed
    name = filters.CharFilter(lookup_expr='icontains')

    class Meta:
        model = Product
        fields = ['category', 'min_price', 'max_price', 'is_featured', 'is_active']
