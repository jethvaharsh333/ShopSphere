import stripe
from django.conf import settings
from django.db import transaction
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from .models import Order, OrderItem, Payment
from .serializers import OrderReadSerializer, OrderCreateSerializer
from apps.interactions.models import CartItem
from rest_framework.serializers import ModelSerializer

class PaymentSerializer(ModelSerializer):
    class Meta:
        model = Payment
        fields = '__all__'

class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """Admin read-only access to all payments."""
    queryset = Payment.objects.all().order_by('-created_at')
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated] # Could add IsAdmin later
    lookup_field = 'payment_id'

stripe.api_key = settings.STRIPE_SECRET_KEY

class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'order_id'

    def get_serializer_class(self):
        if self.action in ['create', 'update']:
            return OrderCreateSerializer
        return OrderReadSerializer

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.select_related("shipping_address", "billing_address", "user").prefetch_related("items")
        if getattr(user, 'is_admin', False) or getattr(user, 'is_staff', False):
            return qs.order_by('-created_at')
        return qs.filter(user=user).order_by('-created_at')

    def create(self, request, *args, **kwargs):
        cart_items = CartItem.objects.filter(cart__user=request.user).select_related('product_id')

        if not cart_items.exists():
            return Response(
                {"detail": "Cart is empty"},
                status=status.HTTP_400_BAD_REQUEST
            )

        subtotal = sum(item.total_price for item in cart_items)
        shipping_cost = 0.00  
        tax_amount = float(subtotal) * 0.08  # 8% Tax
        total_amount = float(subtotal) + shipping_cost + tax_amount

        payment_method = request.data.get('payment_method', 'cod')

        try:
            with transaction.atomic():
                serializer = self.get_serializer(data=request.data)
                serializer.is_valid(raise_exception=True)
                order = serializer.save(
                    user=request.user,
                    subtotal=subtotal,
                    shipping_cost=shipping_cost,
                    tax_amount=tax_amount,
                    total_amount=total_amount,
                    status='delivered',
                    payment_status='pending',
                    payment_method=payment_method
                )

                stripe_line_items = []
                order_items = []

                for item in cart_items:
                    product_obj = item.product_id

                    order_items.append(OrderItem(
                        order=order,
                        product=product_obj,
                        product_name=product_obj.name,
                        unit_price=product_obj.price,
                        quantity=item.quantity
                    ))

                    if payment_method == 'online':
                        stripe_line_items.append({
                            'price_data': {
                                'currency': 'inr',
                                'product_data': {'name': product_obj.name},
                                'unit_amount': int(product_obj.price * 100),
                            },
                            'quantity': item.quantity,
                        })

                OrderItem.objects.bulk_create(order_items)

                if payment_method == 'cod':
                    cart_items.delete()

                response_data = OrderReadSerializer(order).data

                if payment_method == 'online':
                    checkout_session = stripe.checkout.Session.create(
                        line_items=stripe_line_items,
                        mode='payment',
                        billing_address_collection='required',
                        shipping_address_collection={'allowed_countries': ['IN']},
                        success_url=f"{settings.FRONTEND_URL}/payment/success?orderId={order.order_id}",
                        cancel_url=f"{settings.FRONTEND_URL}/payment/cancel",
                        metadata={
                            'order_id': str(order.order_id),
                            'user_id': str(request.user.user_id)
                        }
                    )
                    order.stripe_session_id = checkout_session.id
                    order.save()
                    response_data['checkout_url'] = checkout_session.url

                return Response(response_data, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

@method_decorator(csrf_exempt, name='dispatch')
class StripeWebhookView(viewsets.ViewSet):
    """
    This view receives signals from Stripe servers when payment is confirmed.
    """
    permission_classes = [AllowAny]  

    def create(self, request):
        payload = request.body
        sig_header = request.META.get('HTTP_STRIPE_SIGNATURE')
        event = None

        try:
            event = stripe.Webhook.construct_event(
                payload,
                sig_header,
                settings.STRIPE_WEBHOOK_SECRET
            )
        except ValueError:
            return HttpResponse(status=400)
        except stripe.error.SignatureVerificationError:
            return HttpResponse(status=400)

        if event['type'] == 'checkout.session.completed':
            session = event['data']['object']
            order_id = session.get('metadata', {}).get('order_id')
            user_id = session.get('metadata', {}).get('user_id')

            if order_id:
                try:
                    order = Order.objects.get(order_id=order_id)

                    order.payment_status = 'paid'
                    order.status = 'delivered'
                    order.save()

                    Payment.objects.create(
                        order=order,
                        amount=session['amount_total'] / 100,
                        method='stripe',
                        transaction_id=session.get('payment_intent') or session.get('id'),
                        status='success'
                    )

                    CartItem.objects.filter(cart__user_id=user_id).delete()

                    print(f" Payment Success for Order {order_id}")

                except Order.DoesNotExist:
                    print(f"Order {order_id} not found in webhook")

        return HttpResponse(status=200)
