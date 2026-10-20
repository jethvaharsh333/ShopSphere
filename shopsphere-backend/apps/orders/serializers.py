from rest_framework import serializers
from .models import Order, OrderItem, Payment
from apps.users.serializers import AddressSerializer


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'order_item_id',
            'product',
            'product_name',
            'unit_price',
            'quantity',
        ]


class OrderReadSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    shipping_address = AddressSerializer(read_only=True)

    class Meta:
        model = Order
        fields = [
            'order_id',
            'order_number',
            'status',
            'payment_status',
            'payment_method',
            'subtotal',
            'shipping_cost',
            'tax_amount',
            'total_amount',
            'created_at',
            'items',
            'shipping_address',
        ]


class OrderCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = [
            'shipping_address',
            'billing_address',
            'payment_method',
        ]
