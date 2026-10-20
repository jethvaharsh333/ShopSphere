from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model

User = get_user_model()

class AddressTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email='test@example.com', password='password123')
        self.client.force_authenticate(user=self.user)
        self.url = reverse('address-list')  # Assuming the router registers 'addresses' with basename 'address'

    def test_create_address_camel_case(self):
        """
        Ensure we can create a new address using camelCase keys.
        """
        data = {
            "addressType": "home",
            "addressLine1": "123 Test St",
            "addressLine2": "Apt 4B",
            "city": "Test City",
            "state": "TS",
            "postalCode": "12345",
            "country": "Test Country",
            "isDefault": False
        }
        response = self.client.post(self.url, data, format='json')
        print(f"\nResponse Content: {response.content}")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['address_line_1'], '123 Test St')
