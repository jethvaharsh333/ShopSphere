from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.views import APIView
from rest_framework import viewsets, permissions, filters
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from .models import Category, Product, ProductAttribute
from apps.common.permissions import IsAdminUser
from .serializers import (
    CategorySerializer, ProductSerializer, 
    ProductAttributeSerializer, InventoryGapSerializer
)
from .filters import ProductFilter

from django.db.models import Count, Prefetch

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']

    def get_queryset(self):
        return Category.objects.select_related("parent_id").annotate(
            subcategories_count=Count("subcategories", distinct=True),
            products_count=Count("products", distinct=True),
        )

from pgvector.django import CosineDistance
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.catalog.services.ai_generator_service import AIGeneratorService
from apps.attachments.models import Attachment

class ProductPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 60


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    pagination_class = ProductPagination

    def paginate_queryset(self, queryset):
        # Paginate only when page param is present to preserve backward compat.
        if "page" not in self.request.query_params:
            return None
        return super().paginate_queryset(queryset)

    def get_queryset(self):
        return Product.objects.select_related(
            "category_id__parent_id"
        ).prefetch_related("attributes")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        # Batch-prefetch attachments for serialized products to avoid N+1.
        products = getattr(self, "_attachments_products", None)
        if products is not None:
            product_ids = [str(p.product_id) for p in products]
            attachments = Attachment.objects.filter(
                related_type="product", related_id__in=product_ids
            ).order_by("display_order", "created_at")
            attachments_map = {}
            for att in attachments:
                attachments_map.setdefault(str(att.related_id), []).append(att)
            context["product_attachments_map"] = attachments_map
        return context

    def get_serializer(self, *args, **kwargs):
        instance = args[0] if args else kwargs.get("instance")
        products = []
        if instance is not None:
            if isinstance(instance, Product):
                products = [instance]
            elif hasattr(instance, "__iter__") and not isinstance(instance, (dict, str, bytes)):
                products = [p for p in instance if isinstance(p, Product)]
        self._attachments_products = products
        return super().get_serializer(*args, **kwargs)

    def get_permissions(self):
        # Check who can do what
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'generate_ai_content']:
            return [IsAdminUser()] # Only admins can modify
        return [IsAuthenticatedOrReadOnly()] # Anyone can view
    
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend]
    filterset_class = ProductFilter
    search_fields = ['name', 'description'] 
    ordering_fields = ['price', 'created_at', 'name'] # User adds ?ordering= to the URL => GET /api/catalog/products/?ordering=price,created_at

    @action(detail=False, methods=['post'], permission_classes=[IsAdminUser])
    def generate_ai_content(self, request):
        """
        Receives partial product details and returns an AI-generated description.
        Body: { "name": "...", "category_name": "...", "attributes": [{"name":"Color","value":"Red"}] }
        """
        name = request.data.get('name', '')
        category = request.data.get('category_name', '')
        attributes = request.data.get('attributes', [])
        
        try:
            generator = AIGeneratorService()
            description = generator.generate_description(name, category, attributes)
            return Response({"description": description})
        except Exception as e:
            return Response({"error": str(e)}, status=400)


    @action(detail=True, methods=['get'], permission_classes=[permissions.AllowAny])
    def recommendations(self, request, pk=None):
        """
        Returns up to 4 similar products using pgvector cosine distance on the HuggingFace embeddings.
        """
        try:
            product = self.get_object()
        except Product.DoesNotExist:
            return Response({"error": "Product not found"}, status=404)
            
        if product.embedding is None or len(product.embedding) == 0:
            fallback = Product.objects.filter(category_id=product.category_id).exclude(product_id=product.product_id)[:4]
            serializer = self.get_serializer(fallback, many=True)
            return Response(serializer.data)
            
        # 1. Exclude the current product from being recommended to itself
        # 2. Order by nearest neighbors (smallest cosine distance)
        # 3. Grab the top 4
        similar_products = Product.objects.exclude(product_id=product.product_id).filter(
            embedding__isnull=False
        ).order_by(
            CosineDistance('embedding', product.embedding)
        )[:4]
        
        serializer = self.get_serializer(similar_products, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], url_path='inventory-gaps')
    def inventory_gaps(self, request):
        """
        AI Insight: Finds OOS items with no semantic backups.
        """
        oos_products = Product.objects.filter(quantity=0, is_active=True).select_related('category_id')
        gap_data = []

        for item in oos_products:
            # Find closest in-stock substitute
            best_sub = Product.objects.filter(quantity__gt=0, is_active=True).annotate(
                distance=CosineDistance('embedding', item.embedding)
            ).order_by('distance').first()

            similarity = round((1 - best_sub.distance) * 100, 1) if best_sub else 0
            is_high_risk = best_sub is None or best_sub.distance > 0.18

            gap_data.append({
                "product_id": item.product_id,
                "product_name": item.name,
                "category": item.category_id.name if item.category_id else "N/A",
                "best_alternative": best_sub.name if best_sub else "None",
                "similarity_score": similarity,
                "risk_level": "CRITICAL" if is_high_risk else "LOW",
                "insight": f"Poor match ({similarity}%). Loss of sales likely." if is_high_risk else "Well covered."
            })

        serializer = InventoryGapSerializer(gap_data, many=True)
        return Response(serializer.data)

class ProductAttributeViewSet(viewsets.ModelViewSet):
    queryset = ProductAttribute.objects.all()
    serializer_class = ProductAttributeSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminUser()]
        return [IsAuthenticatedOrReadOnly()]
    
