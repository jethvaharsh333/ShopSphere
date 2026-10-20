from django.db import transaction

class GlobalTransactionMiddleware:
    """
    Ensures every request across the whole project is an atomic transaction.
    BUT - This can cause connection pool exhaustion!
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Only use atomic for non-GET requests to save connections
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            with transaction.atomic():
                response = self.get_response(request)
        else:
            response = self.get_response(request)
        return response