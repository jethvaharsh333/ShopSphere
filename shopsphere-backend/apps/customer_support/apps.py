from django.apps import AppConfig


class CustomerSupportConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.customer_support'

    # def ready(self):
    #     # This forces the initialization code to run BEFORE any API call
    #     import customer_support.utils.vector_store
    #     self._initialized = True
