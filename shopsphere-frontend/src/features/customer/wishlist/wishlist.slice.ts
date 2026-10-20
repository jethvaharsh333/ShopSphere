import { createSlice } from '@reduxjs/toolkit';
import type { WishlistItem, OperationState } from '@/features/admin/types';
import { fetchWishlist, addToWishlist, removeFromWishlist } from './wishlist.thunks';

interface WishlistState {
  items: OperationState<WishlistItem[]>;
  add: OperationState;
  remove: OperationState;
}

const initialState: WishlistState = {
  items: { loading: false, error: null, data: [] },
  add: { loading: false, error: null },
  remove: { loading: false, error: null },
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    resetWishlist(state) {
      state.items = { loading: false, error: null, data: [] };
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchWishlist.pending, (s) => { s.items.loading = true; s.items.error = null; });
    builder.addCase(fetchWishlist.fulfilled, (s, a) => { s.items.loading = false; s.items.data = a.payload; });
    builder.addCase(fetchWishlist.rejected, (s, a) => { s.items.loading = false; s.items.error = a.payload as string; });

    builder.addCase(addToWishlist.pending, (s) => { s.add.loading = true; s.add.error = null; });
    builder.addCase(addToWishlist.fulfilled, (s, a) => { s.add.loading = false; s.items.data?.push(a.payload); });
    builder.addCase(addToWishlist.rejected, (s, a) => { s.add.loading = false; s.add.error = a.payload as string; });

    builder.addCase(removeFromWishlist.pending, (s) => { s.remove.loading = true; s.remove.error = null; });
    builder.addCase(removeFromWishlist.fulfilled, (s, a) => {
      s.remove.loading = false;
      s.items.data = s.items.data?.filter((i) =>  i.wishlistId !== a.payload);
    });
    builder.addCase(removeFromWishlist.rejected, (s, a) => { s.remove.loading = false; s.remove.error = a.payload as string; });
  },
});

export const { resetWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
