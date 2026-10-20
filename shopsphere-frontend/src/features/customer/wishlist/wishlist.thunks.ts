import { createAsyncThunk } from '@reduxjs/toolkit';
import { wishlistApi } from './services/wishlist.api';
import type { WishlistItem } from '@/features/admin/types';

export const fetchWishlist = createAsyncThunk<WishlistItem[], void>(
  'wishlist/fetchWishlist',
  async (_, { rejectWithValue }) => {
    try {
      return await wishlistApi.getByUser();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch wishlist');
    }
  }
);

export const addToWishlist = createAsyncThunk<WishlistItem, { productId: string }>(
  'wishlist/addToWishlist',
  async ({ productId }, { rejectWithValue }) => {
    try {
      return await wishlistApi.addItem(productId);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to add to wishlist');
    }
  }
);

export const removeFromWishlist = createAsyncThunk<string, string>(
  'wishlist/removeFromWishlist',
  async (id, { rejectWithValue }) => {
    try {
      await wishlistApi.removeItem(id);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to remove from wishlist');
    }
  }
);
