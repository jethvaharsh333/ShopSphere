import { createSlice } from '@reduxjs/toolkit';
import type { WishlistItem, OperationState } from '@/features/admin/types';
import { fetchWishlist, addToWishlist, removeFromWishlist } from './wishlist.thunks';

interface WishlistState {
  items: OperationState<WishlistItem[]>;
  add: OperationState;
  remove: OperationState;
  pendingProductIds: string[];
}

const initialState: WishlistState = {
  items: { loading: false, error: null, data: [] },
  add: { loading: false, error: null },
  remove: { loading: false, error: null },
  pendingProductIds: [],
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    resetWishlist(state) {
      state.items = { loading: false, error: null, data: [] };
      state.add = { loading: false, error: null };
      state.remove = { loading: false, error: null };
      state.pendingProductIds = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchWishlist.pending, (s) => { s.items.loading = true; s.items.error = null; });
    builder.addCase(fetchWishlist.fulfilled, (s, a) => { s.items.loading = false; s.items.data = a.payload; });
    builder.addCase(fetchWishlist.rejected, (s, a) => { s.items.loading = false; s.items.error = a.payload as string; });

    builder.addCase(addToWishlist.pending, (s, a) => {
      s.add.loading = true;
      s.add.error = null;

      const pendingProductIds = Array.isArray(s.pendingProductIds)
        ? s.pendingProductIds
        : [];
      if (!pendingProductIds.includes(a.meta.arg.productId)) {
        pendingProductIds.push(a.meta.arg.productId);
      }
      s.pendingProductIds = pendingProductIds;
    });
    builder.addCase(addToWishlist.fulfilled, (s, a) => {
      s.add.loading = false;
      s.pendingProductIds = (
        Array.isArray(s.pendingProductIds) ? s.pendingProductIds : []
      ).filter((productId) => productId !== a.meta.arg.productId);
      s.items.data?.push(a.payload);
    });
    builder.addCase(addToWishlist.rejected, (s, a) => {
      s.add.loading = false;
      s.pendingProductIds = (
        Array.isArray(s.pendingProductIds) ? s.pendingProductIds : []
      ).filter((productId) => productId !== a.meta.arg.productId);
      s.add.error = a.payload as string;
    });

    builder.addCase(removeFromWishlist.pending, (s, a) => {
      s.remove.loading = true;
      s.remove.error = null;

      const productId = s.items.data?.find(
        (item) => item.wishlistId === a.meta.arg
      )?.productId;
      const pendingProductIds = Array.isArray(s.pendingProductIds)
        ? s.pendingProductIds
        : [];
      if (productId && !pendingProductIds.includes(productId)) {
        pendingProductIds.push(productId);
      }
      s.pendingProductIds = pendingProductIds;
    });
    builder.addCase(removeFromWishlist.fulfilled, (s, a) => {
      const productId = s.items.data?.find(
        (item) => item.wishlistId === a.payload
      )?.productId;

      s.remove.loading = false;
      s.pendingProductIds = (
        Array.isArray(s.pendingProductIds) ? s.pendingProductIds : []
      ).filter((id) => id !== productId);
      s.items.data = s.items.data?.filter((i) => i.wishlistId !== a.payload);
    });
    builder.addCase(removeFromWishlist.rejected, (s, a) => {
      const productId = s.items.data?.find(
        (item) => item.wishlistId === a.meta.arg
      )?.productId;

      s.remove.loading = false;
      s.pendingProductIds = (
        Array.isArray(s.pendingProductIds) ? s.pendingProductIds : []
      ).filter((id) => id !== productId);
      s.remove.error = a.payload as string;
    });
  },
});

export const { resetWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
