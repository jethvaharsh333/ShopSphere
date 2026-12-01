import { useAppDispatch, useAppSelector } from '@/hooks';
import { fetchWishlist, addToWishlist, removeFromWishlist } from './wishlist.thunks';

export const useWishlist = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector((s) => s.wishlist);

  return {
    items: state?.items?.data ?? [],
    loading: state?.items?.loading ?? false,
    error: state?.items?.error ?? null,
    adding: state?.add?.loading ?? false,
    pendingProductIds: state?.pendingProductIds ?? [],

    loadWishlist: () => dispatch(fetchWishlist()),
    addItem: (productId: string) => dispatch(addToWishlist({ productId })),
    removeItem: (id: string) => dispatch(removeFromWishlist(id)),
    isInWishlist: (productId: string) => (state?.items?.data ?? []).some((i) => i.productId === productId),
  };
};
