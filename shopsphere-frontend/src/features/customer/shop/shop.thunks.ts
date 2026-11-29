import { createAsyncThunk } from '@reduxjs/toolkit';
import { shopApi, type PaginatedProducts } from './services/shop.api';
import type { Product, Category, Banner } from '@/features/admin/types';

export const fetchShopProducts = createAsyncThunk<PaginatedProducts, {
  categoryId?: string; search?: string; isFeatured?: boolean; minPrice?: number; maxPrice?: number; rating?: number; page?: number; pageSize?: number; _sort?: string; _order?: string;
} | undefined>(
  'shop/fetchProducts',
  async (params, { rejectWithValue }) => {
    try {
      return await shopApi.getProducts(params);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch products');
    }
  }
);

export const fetchShopProductById = createAsyncThunk<Product, string>(
  'shop/fetchProductById',
  async (id, { rejectWithValue }) => {
    try {
      return await shopApi.getProductById(id);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch product');
    }
  }
);

export const fetchShopCategories = createAsyncThunk<Category[]>(
  'shop/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      return await shopApi.getCategories();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch categories');
    }
  }
);

export const fetchActiveBanners = createAsyncThunk<Banner[]>(
  'shop/fetchBanners',
  async (_, { rejectWithValue }) => {
    try {
      return await shopApi.getActiveBanners();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch banners');
    }
  }
);
