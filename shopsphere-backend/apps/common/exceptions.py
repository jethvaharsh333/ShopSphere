from rest_framework.views import exception_handler

def global_exception_handler(exc, context):
    """Global handler to ensure all errors return a consistent JSON format."""
    response = exception_handler(exc, context)
    if response is not None:
        response.data['status_code'] = response.status_code
        response.data['status'] = 'error'
    return response
