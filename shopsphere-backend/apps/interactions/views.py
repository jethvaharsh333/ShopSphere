from rest_framework import viewsets, permissions, status, serializers
from rest_framework.response import Response
from rest_framework.decorators import action
from .models import CartItem, Wishlist, ProductReview
from .serializers import CartItemSerializer, WishlistSerializer, ProductReviewSerializer, AdminProductReviewSerializer
from apps.orders.models import Order
from django.db.models import Q
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from apps.attachments.models import Attachment

from djangorestframework_camel_case.parser import CamelCaseJSONParser
from .services import cart_service
from apps.interactions.services.moderation_service import ReviewModerationService

class CartViewSet(viewsets.ModelViewSet):
    parser_classes = [CamelCaseJSONParser, MultiPartParser, FormParser, JSONParser]
    queryset = CartItem.objects.none()
    serializer_class = CartItemSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'cart_item_id'

    def get_queryset(self):
        context = getattr(self, "_cart_context", None)
        if context is None:
            context = cart_service.get_cart_context(self.request)
            self._cart_context = context

        if context.cart is None:
            return CartItem.objects.none()

        return CartItem.objects.filter(cart=context.cart).select_related(
            "product_id__category_id__parent_id"
        ).prefetch_related("product_id__attributes")

    def _collect_product_ids(self, instance):
        items = []
        if instance is None:
            return items
        if isinstance(instance, CartItem):
            return [instance]
        if hasattr(instance, "__iter__") and not isinstance(instance, (dict, str, bytes)):
            return [i for i in instance if isinstance(i, CartItem)]
        return items

    def get_serializer(self, *args, **kwargs):
        instance = args[0] if args else kwargs.get("instance")
        self._cart_items = self._collect_product_ids(instance)
        return super().get_serializer(*args, **kwargs)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        cart_items = getattr(self, "_cart_items", [])
        if cart_items:
            product_ids = [str(i.product_id_id) for i in cart_items]
            attachments = Attachment.objects.filter(
                related_type="product", related_id__in=product_ids
            ).order_by("display_order", "created_at")
            attachments_map = {}
            for att in attachments:
                attachments_map.setdefault(str(att.related_id), []).append(att)
            context["product_attachments_map"] = attachments_map
        return context

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = serializer.validated_data['product_id']
        quantity = serializer.validated_data.get('quantity', 1)

        self._cart_context = cart_service.get_cart_context(request, create=True)
        item = cart_service.add_item(self._cart_context.cart, product, quantity)

        return Response(
            self.get_serializer(item).data,
            status=status.HTTP_201_CREATED,
        )

    def perform_update(self, serializer):
        instance = serializer.save()
        cart_service.touch_guest_cart(instance.cart)
        return instance

    def perform_destroy(self, instance):
        cart = instance.cart
        instance.delete()
        cart_service.touch_guest_cart(cart)

    @action(detail=False, methods=['delete'])
    def clear(self, request):
        context = cart_service.get_cart_context(request)
        self._cart_context = context

        if context.cart is not None:
            cart_service.clear_cart(context.cart)

        if context.is_guest:
            context.should_set_cookie = False
            context.should_clear_cookie = True

        return Response(status=status.HTTP_204_NO_CONTENT)

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        context = getattr(self, "_cart_context", None)
        if context is not None:
            cart_service.apply_cart_cookie(response, context)
        return response

class WishlistViewSet(viewsets.ModelViewSet):
    queryset = Wishlist.objects.none()
    serializer_class = WishlistSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'wishlist_id'

    def get_queryset(self):
        return Wishlist.objects.filter(user_id=self.request.user).select_related(
            "product_id__category_id__parent_id"
        ).prefetch_related("product_id__attributes")

    def _collect_wishlist_items(self, instance):
        if instance is None:
            return []
        if isinstance(instance, Wishlist):
            return [instance]
        if hasattr(instance, "__iter__") and not isinstance(instance, (dict, str, bytes)):
            return [i for i in instance if isinstance(i, Wishlist)]
        return []

    def get_serializer(self, *args, **kwargs):
        instance = args[0] if args else kwargs.get("instance")
        self._wishlist_items = self._collect_wishlist_items(instance)
        return super().get_serializer(*args, **kwargs)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        items = getattr(self, "_wishlist_items", [])
        if items:
            product_ids = [str(i.product_id_id) for i in items]
            attachments = Attachment.objects.filter(
                related_type="product", related_id__in=product_ids
            ).order_by("display_order", "created_at")
            attachments_map = {}
            for att in attachments:
                attachments_map.setdefault(str(att.related_id), []).append(att)
            context["product_attachments_map"] = attachments_map
        return context

    def perform_create(self, serializer):
        serializer.save(user_id=self.request.user)

 

class ProductReviewViewSet(viewsets.ModelViewSet):
    queryset = ProductReview.objects.none()
    # serializer_class = ProductReviewSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    lookup_field = 'review_id'

    def get_serializer_class(self):
        if self.request.user.is_authenticated and self.request.user.is_admin:
            return AdminProductReviewSerializer
        return ProductReviewSerializer

    def get_queryset(self):
        user = self.request.user
        queryset = ProductReview.objects.select_related("user_id", "product_id").all()
        is_admin = user.is_authenticated and (getattr(user, 'is_admin', False) or user.is_staff)

        if not is_admin:
            # CUSTOMER/ANONYMOUS FILTERING:
            # Show if (Approved) OR (It belongs to the current logged-in user)
        # # User sees approved reviews OR their own pending ones
        #     if user.is_authenticated:
        #         queryset = queryset.filter(Q(moderation_status='approved') | Q(user_id=user))
            
            # Anonymous users only see approved reviews
            queryset = queryset.filter(moderation_status='approved')
        
        status_param = self.request.query_params.get('status')
        print(status_param)
        if status_param:
            queryset = queryset.filter(moderation_status=status_param)

        # 3. PRODUCT FILTER
        product_id = self.request.query_params.get('product_id')
        print(product_id)
        if product_id:
            queryset = queryset.filter(product_id=product_id)

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # ... (Duplicate and Purchase Checks) ...
        user = request.user
        product = serializer.validated_data.get('product_id')
        
        # Perform Checks
        if ProductReview.objects.filter(user_id=user, product_id=product).exists():
            return Response({"product_id": "Already reviewed."}, status=400)
            
        if not Order.objects.filter(user=user, items__product=product, status='delivered').exists():
            return Response({"product_id": "Purchase required."}, status=400)

        # Moderation
        title = serializer.validated_data.get('title', '')
        comment = serializer.validated_data.get('comment', '')
        is_safe, reason = ReviewModerationService().moderate_review(f"{title}\n{comment}")

        if not is_safe:
            # SAVE AS PENDING AND RETURN ERROR
            serializer.save(user_id=user, moderation_status='pending', moderation_notes=reason)
            return Response(
                {"comment": f"Flagged for moderation: {reason}"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # SUCCESS
        instance = serializer.save(user_id=user, moderation_status='approved')
        return Response(self.get_serializer(instance).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        print(request.data)
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)

        user = request.user
        # 1. Admin bypass
        if user.is_staff or (hasattr(user, 'is_admin') and user.is_admin):
            serializer.save() # Use save() directly to be safe
            print(serializer.data)
            return Response(serializer.data)

        # 2. Customer: check if text changed
        new_title = serializer.validated_data.get('title', instance.title)
        new_comment = serializer.validated_data.get('comment', instance.comment)

        if new_title != instance.title or new_comment != instance.comment:
            is_safe, reason = ReviewModerationService().moderate_review(f"{new_title}\n{new_comment}")
            
            if not is_safe:
                # Save as pending and STOP here
                serializer.save(moderation_status='pending', moderation_notes=f"Edit Flagged: {reason}")
                return Response(
                    {"comment": f"Update flagged: {reason}"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # If safe, save as approved
            serializer.save(moderation_status='approved', moderation_notes="AI Approved Edit")
        else:
            # 3. No text change (e.g. only rating changed), just save
            serializer.save()

        return Response(serializer.data)