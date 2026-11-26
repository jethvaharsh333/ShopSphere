from rest_framework import serializers
from .models import Category, Product, ProductAttribute
from apps.attachments.models import Attachment 
from apps.attachments.serializers import AttachmentSerializer

class CategorySerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source='parent_id.name', read_only=True, default=None)
    subcategories_count = serializers.IntegerField(source='subcategories.count', read_only=True)
    products_count = serializers.IntegerField(source='products.count', read_only=True)

    class Meta:
        model = Category
        fields = [
            'category_id', 'name', 'parent_id', 'parent_name', 
            'description', 'theme_config', 'subcategories_count', 'products_count'
        ]

class ProductAttributeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductAttribute
        fields = ['attribute_id', 'product_id' ,'name', 'value']
        read_only_fields = ['attribute_id', 'product_id']

class ProductSerializer(serializers.ModelSerializer):
    attributes = ProductAttributeSerializer(many=True, required=False)
    category_name = serializers.CharField(source='category_id.name', read_only=True)
    parent_category_id = serializers.UUIDField(source='category_id.parent_id.category_id', read_only=True, default=None)
    parent_category_name = serializers.CharField(source='category_id.parent_id.name', read_only=True, default=None)
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            'product_id', 'name', 'description', 'price', 
            'quantity', 'category_id', 'category_name', 
            'parent_category_id', 'parent_category_name',
            'is_active', 'is_featured', 'attributes',
            'attachments', 'created_at', 'updated_at'
        ]

    def create(self, validated_data):
        attributes_data = validated_data.pop('attributes', [])
        product = Product.objects.create(**validated_data)
        for attr_data in attributes_data:
            ProductAttribute.objects.create(product_id=product, **attr_data)
        return product

    def update(self, instance, validated_data):
        attributes_data = validated_data.pop('attributes', None)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if attributes_data is not None:
            instance.attributes.all().delete()
            for attr_data in attributes_data:
                ProductAttribute.objects.create(product_id=instance, **attr_data)

        return instance

    def get_attachments(self, obj):
        qs = Attachment.objects.filter(
            related_type="product",
            related_id=obj.product_id
        ).order_by("display_order", "created_at")
        return AttachmentSerializer(qs, many=True).data
    
class InventoryGapSerializer(serializers.Serializer):
    product_id = serializers.UUIDField()
    product_name = serializers.CharField()
    category = serializers.CharField()
    best_alternative = serializers.CharField()
    similarity_score = serializers.FloatField()
    risk_level = serializers.CharField()
    insight = serializers.CharField()