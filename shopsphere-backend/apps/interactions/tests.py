from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User

from .models import Cart, CartItem


@override_settings(
    GUEST_CART_COOKIE_SECURE=False,
    GUEST_CART_TTL_DAYS=30,
)
class GuestCartTests(APITestCase):
    password = "Str0ng!Pass"

    def setUp(self):
        from apps.catalog.models import Product

        self.iphone = Product.objects.bulk_create(
            [
                Product(
                    name="iPhone",
                    price=Decimal("100.00"),
                    quantity=10,
                    is_active=True,
                )
            ]
        )[0]
        self.headphones = Product.objects.bulk_create(
            [
                Product(
                    name="Headphones",
                    price=Decimal("50.00"),
                    quantity=10,
                    is_active=True,
                )
            ]
        )[0]

    def add_guest_item(self, product, quantity=1):
        return self.client.post(
            "/api/interactions/cart/",
            {"productId": str(product.product_id), "quantity": quantity},
            format="json",
        )

    def create_verified_user(self, email="user@example.com"):
        return User.objects.create_user(
            email=email,
            password=self.password,
            email_verified=True,
        )

    def test_guest_add_creates_cart_and_sets_cookie(self):
        response = self.add_guest_item(self.iphone, quantity=2)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        cookie = response.cookies.get("guest_cart_id")
        self.assertIsNotNone(cookie)

        cart = Cart.objects.get(cart_id=cookie.value)
        self.assertIsNone(cart.user_id)
        self.assertIsNotNone(cart.expires_at)
        self.assertEqual(cart.items.get(product_id=self.iphone).quantity, 2)
        self.assertNotIn("100.00", cookie.value)
        self.assertEqual(response.data["quantity"], 2)

    def test_guest_cart_is_restored_from_cookie(self):
        self.add_guest_item(self.iphone, quantity=1)

        response = self.client.get("/api/interactions/cart/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.json()[0]["productId"],
            str(self.iphone.product_id),
        )

    def test_clearing_browser_cookie_starts_a_new_guest_cart(self):
        first_add = self.add_guest_item(self.iphone, quantity=1)
        first_cookie = first_add.cookies["guest_cart_id"].value

        self.client.cookies.clear()

        response = self.client.get("/api/interactions/cart/")
        self.assertEqual(response.data, [])
        self.assertNotIn("guest_cart_id", response.cookies)

        second_add = self.add_guest_item(self.headphones, quantity=1)
        second_cookie = second_add.cookies["guest_cart_id"].value
        self.assertNotEqual(second_cookie, first_cookie)

    def test_expired_guest_cart_is_cleared(self):
        self.add_guest_item(self.iphone, quantity=1)
        cart = Cart.objects.get(user__isnull=True)
        cart.expires_at = timezone.now() - timedelta(seconds=1)
        cart.save(update_fields=["expires_at"])

        response = self.client.get("/api/interactions/cart/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])
        self.assertFalse(Cart.objects.filter(cart_id=cart.cart_id).exists())
        self.assertEqual(
            response.cookies["guest_cart_id"].value,
            "",
        )

    def test_login_merges_guest_cart_and_user_cart_wins_duplicates(self):
        user = self.create_verified_user()
        user_cart = Cart.objects.create(user=user)
        CartItem.objects.create(
            cart=user_cart,
            product_id=self.iphone,
            quantity=1,
        )

        self.add_guest_item(self.iphone, quantity=1)
        self.add_guest_item(self.headphones, quantity=2)

        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user_cart.refresh_from_db()
        self.assertEqual(user_cart.items.get(product_id=self.iphone).quantity, 1)
        self.assertEqual(
            user_cart.items.get(product_id=self.headphones).quantity,
            2,
        )
        self.assertFalse(Cart.objects.filter(user__isnull=True).exists())
        self.assertEqual(response.cookies["guest_cart_id"].value, "")

    def test_registration_assigns_guest_cart(self):
        self.add_guest_item(self.iphone, quantity=3)

        with patch("apps.authentication.views.send_verification_email"):
            response = self.client.post(
                "/api/auth/register/",
                {
                    "email": "new@example.com",
                    "password": self.password,
                    "confirm_password": self.password,
                },
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email="new@example.com")
        user_cart = Cart.objects.get(user=user)
        self.assertEqual(user_cart.items.get(product_id=self.iphone).quantity, 3)
        self.assertFalse(Cart.objects.filter(user__isnull=True).exists())
        self.assertEqual(response.cookies["guest_cart_id"].value, "")

    def test_logout_keeps_user_cart_and_clears_cookie(self):
        user = self.create_verified_user()
        login = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": self.password},
            format="json",
        )
        access = login.data["access"]
        refresh = login.data["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        self.add_guest_item(self.iphone, quantity=2)

        response = self.client.post(
            "/api/auth/logout/",
            {"refresh": refresh},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_205_RESET_CONTENT)
        self.assertEqual(
            CartItem.objects.get(cart__user=user).quantity,
            2,
        )
        self.assertEqual(response.cookies["guest_cart_id"].value, "")

        self.client.credentials()
        guest_response = self.client.get("/api/interactions/cart/")
        self.assertEqual(guest_response.data, [])
