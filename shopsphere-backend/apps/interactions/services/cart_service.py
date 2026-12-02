from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.interactions.models import Cart, CartItem


@dataclass
class CartContext:
    cart: Cart | None
    is_guest: bool = False
    should_set_cookie: bool = False
    should_clear_cookie: bool = False


def _cookie_name():
    return getattr(settings, "GUEST_CART_COOKIE_NAME", "guest_cart_id")


def _cookie_path():
    return getattr(settings, "GUEST_CART_COOKIE_PATH", "/api")


def _cookie_samesite():
    return getattr(settings, "GUEST_CART_COOKIE_SAMESITE", "Lax")


def _cookie_secure():
    return bool(getattr(settings, "GUEST_CART_COOKIE_SECURE", False))


def _cookie_max_age():
    return int(
        getattr(settings, "GUEST_CART_COOKIE_MAX_AGE", 30 * 24 * 60 * 60)
    )


def _guest_ttl():
    return timedelta(days=int(getattr(settings, "GUEST_CART_TTL_DAYS", 30)))


def set_guest_cart_cookie(response, cart_id):
    response.set_cookie(
        key=_cookie_name(),
        value=str(cart_id),
        max_age=_cookie_max_age(),
        path=_cookie_path(),
        secure=_cookie_secure(),
        httponly=True,
        samesite=_cookie_samesite(),
    )


def clear_guest_cart_cookie(response):
    response.delete_cookie(
        key=_cookie_name(),
        path=_cookie_path(),
        samesite=_cookie_samesite(),
    )


def apply_cart_cookie(response, context: CartContext):
    if context.should_set_cookie and context.cart is not None:
        set_guest_cart_cookie(response, context.cart.cart_id)
    elif context.should_clear_cookie:
        clear_guest_cart_cookie(response)
    return response


def _get_user_cart(user, create=False):
    if create:
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart
    return Cart.objects.filter(user=user).first()


def get_guest_cart(request):
    """Return ``(cart, should_clear_cookie)`` for the guest cart cookie."""
    raw_cart_id = request.COOKIES.get(_cookie_name())
    if not raw_cart_id:
        return None, False

    try:
        cart_id = uuid.UUID(str(raw_cart_id))
    except (TypeError, ValueError, AttributeError):
        return None, True

    cart = Cart.objects.filter(cart_id=cart_id, user__isnull=True).first()
    if cart is None:
        return None, True

    if cart.is_expired:
        cart.delete()
        return None, True

    return cart, False


def touch_guest_cart(cart: Cart):
    if cart is None or not cart.is_guest:
        return cart

    cart.expires_at = timezone.now() + _guest_ttl()
    cart.save(update_fields=["expires_at", "updated_at"])
    return cart


def get_cart_context(request, create=False) -> CartContext:
    user = getattr(request, "user", None)
    if user is not None and user.is_authenticated:
        return CartContext(cart=_get_user_cart(user, create=create))

    guest_cart, should_clear_cookie = get_guest_cart(request)
    if guest_cart is not None:
        touch_guest_cart(guest_cart)
        return CartContext(
            cart=guest_cart,
            is_guest=True,
            should_set_cookie=True,
            should_clear_cookie=should_clear_cookie,
        )

    if create:
        cart = Cart.objects.create(expires_at=timezone.now() + _guest_ttl())
        return CartContext(cart=cart, is_guest=True, should_set_cookie=True)

    return CartContext(
        cart=None,
        is_guest=True,
        should_clear_cookie=should_clear_cookie,
    )


def add_item(cart: Cart, product, quantity=1):
    quantity = max(1, int(quantity or 1))

    with transaction.atomic():
        locked_cart = Cart.objects.select_for_update().get(pk=cart.pk)
        item = (
            CartItem.objects.select_for_update()
            .filter(cart=locked_cart, product_id=product)
            .first()
        )

        if item is not None:
            item.quantity += quantity
            item.save(update_fields=["quantity"])
        else:
            item = CartItem.objects.create(
                cart=locked_cart,
                product_id=product,
                quantity=quantity,
            )

        touch_guest_cart(locked_cart)

    return CartItem.objects.select_related(
        "product_id__category_id__parent_id"
    ).prefetch_related("product_id__attributes").get(pk=item.pk)


def clear_cart(cart: Cart):
    """Clear a cart. Returns True when the guest cart itself was deleted."""
    with transaction.atomic():
        cart.items.all().delete()

        if cart.is_guest:
            cart.delete()
            return True

        cart.save(update_fields=["updated_at"])
        return False


def merge_guest_cart_into_user(guest_cart: Cart | None, user):
    if guest_cart is None:
        return None

    with transaction.atomic():
        locked_guest_cart = (
            Cart.objects.select_for_update()
            .filter(pk=guest_cart.pk, user__isnull=True)
            .first()
        )
        if locked_guest_cart is None:
            return None

        if locked_guest_cart.is_expired:
            locked_guest_cart.delete()
            return None

        user_cart, _ = Cart.objects.select_for_update().get_or_create(user=user)

        for guest_item in locked_guest_cart.items.select_related("product_id"):
            duplicate = CartItem.objects.filter(
                cart=user_cart,
                product_id=guest_item.product_id,
            ).exists()

            if duplicate:
                # The logged-in user's existing quantity wins.
                guest_item.delete()
            else:
                guest_item.cart = user_cart
                guest_item.save(update_fields=["cart"])

        user_cart.expires_at = None
        user_cart.save(update_fields=["expires_at", "updated_at"])
        locked_guest_cart.delete()

        return user_cart
