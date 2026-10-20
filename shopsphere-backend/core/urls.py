"""
URL configuration for core project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
import logging
import traceback

logger = logging.getLogger(__name__)

from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from django.http import JsonResponse
from rest_framework.decorators import api_view, renderer_classes
from django.views.decorators.csrf import csrf_exempt
from rest_framework.renderers import StaticHTMLRenderer

@api_view(['GET', 'POST'])
@csrf_exempt
def trigger_error(request):
    """Simple endpoint to trigger an error for log monitoring"""
    try:
        # This will cause a division by zero error
        result = 1 / 0
        return JsonResponse({"status": "success", "result": result})
    except Exception as e:
        # This error will be captured by Promtail and sent to Loki
        logger.error(f"Error in trigger_error: {str(e)}", exc_info=True)
        return JsonResponse({
            "error": str(e),
            "message": "Error triggered! Check Grafana/Loki for logs",
            "type": type(e).__name__
        }, status=500)

@extend_schema(
    exclude=False, # Force inclusion in schema
    responses={200: str},
    description="Prometheus metrics for monitoring."
)
@api_view(['GET'])
@renderer_classes([StaticHTMLRenderer]) # Metrics are plain text/html, not JSON
def metrics_view(request):
    """Export Prometheus metrics."""
    from django_prometheus.exports import ExportToDjangoView
    return ExportToDjangoView(request)

@extend_schema(responses={200: dict}) # Optional: adds more detail to docs
@api_view(['GET'])
def health_check(request):
    return Response({"status": "healthy api: TRUE"})

urlpatterns = [
    path('api/admin/', admin.site.urls),

    # Apps
    path('api/auth/', include('apps.authentication.urls')),
    path('api/users/', include('apps.users.urls')), 
    path('api/catalog/', include('apps.catalog.urls')),
    path('api/interactions/', include('apps.interactions.urls')),
    path("api/orders/", include("apps.orders.urls")),
    path("api/support/", include("apps.customer_support.urls")),
    path('api/health/', health_check, name='health-check'),
    path('api/error/', trigger_error, name='trigger-error'),
    path("api/", include("apps.attachments.urls")),

    path('', include('django_prometheus.urls')), 
    path('api/cpu/', metrics_view, name='prometheus-metrics'),

    # Swagger
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
]

from django.conf import settings
from django.conf.urls.static import static

# Ensure static files are served correctly even when using ASGI/Daphne in development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)