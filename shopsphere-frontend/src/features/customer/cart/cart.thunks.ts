import { createAsyncThunk } from '@reduxjs/toolkit';
import { cartApi } from './services/cart.api';
import type { CartItem } from '@/features/admin/types';

export const fetchCart = createAsyncThunk<CartItem[]>(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      return await cartApi.getByUser();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch cart');
    }
  }
);

export const addToCart = createAsyncThunk<CartItem, { productId: string; quantity?: number }>(
  'cart/addToCart',
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      return await cartApi.addItem(productId, quantity);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to add to cart');
    }
  }
);

export const updateCartQuantity = createAsyncThunk<CartItem, { id: string; quantity: number }>(
  'cart/updateQuantity',
  async ({ id, quantity }, { rejectWithValue }) => {
    try {
      return await cartApi.updateQuantity(id, quantity);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to update quantity');
    }
  }
);

export const removeFromCart = createAsyncThunk<string, string>(
  'cart/removeFromCart',
  async (id, { rejectWithValue }) => {
    try {
      await cartApi.removeItem(id);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to remove item');
    }
  }
);

export const clearCart = createAsyncThunk<void, void>(
  'cart/clearCart',
  async (_, { rejectWithValue }) => {
    try {
      await cartApi.clearCart();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to clear cart');
    }
  }
);
