from rest_framework import serializers
from .models import CartItem, Wishlist, ProductReview
from apps.catalog.serializers import ProductSerializer

class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(source='product_id', read_only=True)
    # subtotal = serializers.DecimalField(source='total_price', max_digits=10, decimal_places=2, read_only=True)
    
    class Meta:
        model = CartItem
        fields = ['cart_item_id', 'product_id', 'quantity', 'added_at', 'product']

class WishlistSerializer(serializers.ModelSerializer):
    product = ProductSerializer(source='product_id', read_only=True)

    class Meta:
        model = Wishlist
        fields = ['wishlist_id', 'product_id', 'added_at', 'product']

class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user_id.first_name', read_only=True)

    class Meta:
        model = ProductReview
        fields = [
            'review_id', 'product_id', 'user_name',
            'rating', 'title', 'comment', 'created_at'
        ]
        read_only_fields = ['review_id', 'created_at']

    def validate_rating(self, value):
        if not (1 <= value <= 5):
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

class AdminProductReviewSerializer(ProductReviewSerializer):
    class Meta(ProductReviewSerializer.Meta):
        model = ProductReview
        # Explicitly listing fields ensures moderation_status is included
        fields = [
            'review_id', 'product_id', 'user_id', 'rating', 
            'title', 'comment', 'moderation_status', 
            'moderation_notes', 'created_at'
        ]
