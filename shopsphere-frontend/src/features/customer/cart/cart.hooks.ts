import { useAppDispatch, useAppSelector } from '@/hooks';
import { fetchCart, addToCart, updateCartQuantity, removeFromCart, clearCart } from './cart.thunks';

export const useCart = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.cart);

  return {
    items: state?.items?.data ?? [],
    loading: state?.items?.loading ?? false,
    error: state?.items?.error ?? null,
    addingProductIds: state?.add?.productIds ?? [],
    removingCartItemIds: state?.remove?.cartItemIds ?? [],
    totalItems: (state?.items?.data ?? []).reduce((sum, i) => sum + i.quantity, 0),
    totalPrice: (state?.items?.data ?? []).reduce((sum, i) => sum + (i.product?.price ?? 0) * i.quantity, 0),

    loadCart: () => dispatch(fetchCart()),
    addItem: (productId: string, quantity?: number) => dispatch(addToCart({ productId, quantity })),
    updateQuantity: (id: string, quantity: number) => dispatch(updateCartQuantity({ id, quantity })),
    removeItem: (id: string) => dispatch(removeFromCart(id)),
    emptyCart: () => dispatch(clearCart()),
  };
};
