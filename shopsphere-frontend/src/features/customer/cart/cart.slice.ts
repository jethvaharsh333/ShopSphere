import { createSlice } from '@reduxjs/toolkit';
import type { CartItem, OperationState } from '@/features/admin/types';
import { fetchCart, addToCart, updateCartQuantity, removeFromCart, clearCart } from './cart.thunks';

interface CartAddState extends OperationState {
  productIds: string[];
}

interface CartRemoveState extends OperationState {
  cartItemIds: string[];
}

interface CartState {
  items: OperationState<CartItem[]>;
  add: CartAddState;
  update: OperationState;
  remove: CartRemoveState;
}

const initialState: CartState = {
  items: { loading: false, error: null, data: [] },
  add: { loading: false, error: null, productIds: [] },
  update: { loading: false, error: null },
  remove: { loading: false, error: null, cartItemIds: [] },
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart(state) {
      state.items = { loading: false, error: null, data: [] };
      state.add = { loading: false, error: null, productIds: [] };
      state.update = { loading: false, error: null };
      state.remove = { loading: false, error: null, cartItemIds: [] };
    },
  },
  extraReducers: (builder) => {
    // Fetch
    builder.addCase(fetchCart.pending, (state) => { state.items.loading = true; state.items.error = null; });
    builder.addCase(fetchCart.fulfilled, (state, action) => { state.items.loading = false; state.items.data = action.payload; });
    builder.addCase(fetchCart.rejected, (state, action) => { state.items.loading = false; state.items.error = action.payload as string; });

    // Add
    builder.addCase(addToCart.pending, (state, action) => {
      state.add.loading = true;
      state.add.error = null;

      const productIds = Array.isArray(state.add.productIds)
        ? state.add.productIds
        : [];
      if (!productIds.includes(action.meta.arg.productId)) {
        productIds.push(action.meta.arg.productId);
      }
      state.add.productIds = productIds;
    });
    builder.addCase(addToCart.fulfilled, (state, action) => {
      state.add.productIds = (
        Array.isArray(state.add.productIds) ? state.add.productIds : []
      ).filter((productId) => productId !== action.meta.arg.productId);
      state.add.loading = state.add.productIds.length > 0;

      const index = state.items.data?.findIndex((i) => i.cartItemId === action.payload.cartItemId);
      if (index !== undefined && index !== -1 && state.items.data) {
        // Update existing item
        state.items.data[index] = { ...state.items.data[index], ...action.payload };
      } else {
        // Add new item
        state.items.data?.push(action.payload);
      }
    });
    builder.addCase(addToCart.rejected, (state, action) => {
      state.add.productIds = (
        Array.isArray(state.add.productIds) ? state.add.productIds : []
      ).filter((productId) => productId !== action.meta.arg.productId);
      state.add.loading = state.add.productIds.length > 0;
      state.add.error = action.payload as string;
    });

    // Update quantity
    builder.addCase(updateCartQuantity.pending, (state) => { state.update.loading = true; state.update.error = null; });
    builder.addCase(updateCartQuantity.fulfilled, (state, action) => {
      state.update.loading = false;
      state.items.data = state.items.data?.map((i) => {
        if (i.cartItemId === action.payload.cartItemId) {
          // Merge the new data with existing data to preserve expanded product info
          // action.payload from json-server PATCH response doesn't have expanded localized fields
          return { ...i, ...action.payload, product: i.product };
        }
        return i;
      });
    });
    builder.addCase(updateCartQuantity.rejected, (state, action) => { state.update.loading = false; state.update.error = action.payload as string; });

    // Remove
    builder.addCase(removeFromCart.pending, (state, action) => {
      state.remove.loading = true;
      state.remove.error = null;

      const cartItemIds = Array.isArray(state.remove.cartItemIds)
        ? state.remove.cartItemIds
        : [];
      if (!cartItemIds.includes(action.meta.arg)) {
        cartItemIds.push(action.meta.arg);
      }
      state.remove.cartItemIds = cartItemIds;
    });
    builder.addCase(removeFromCart.fulfilled, (state, action) => {
      state.remove.cartItemIds = (
        Array.isArray(state.remove.cartItemIds) ? state.remove.cartItemIds : []
      ).filter((cartItemId) => cartItemId !== action.payload);
      state.remove.loading = state.remove.cartItemIds.length > 0;
      state.items.data = state.items.data?.filter((i) => i.cartItemId !== action.payload);
    });
    builder.addCase(removeFromCart.rejected, (state, action) => {
      state.remove.cartItemIds = (
        Array.isArray(state.remove.cartItemIds) ? state.remove.cartItemIds : []
      ).filter((cartItemId) => cartItemId !== action.meta.arg);
      state.remove.loading = state.remove.cartItemIds.length > 0;
      state.remove.error = action.payload as string;
    });

    // Clear
    builder.addCase(clearCart.fulfilled, (state) => { state.items.data = []; });
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
