import { createSlice } from '@reduxjs/toolkit';
import type { Product, Category, Banner, OperationState } from '@/features/admin/types';
import { fetchShopProducts, fetchShopProductById, fetchShopCategories, fetchActiveBanners } from './shop.thunks';
import type { PaginatedProducts } from './services/shop.api';

interface ShopState {
  products: OperationState<PaginatedProducts>;
  selectedProduct: OperationState<Product | null>;
  categories: OperationState<Category[]>;
  banners: OperationState<Banner[]>;
  compareList: string[]; // product IDs
}

const emptyProducts: PaginatedProducts = { results: [], count: 0, next: null, previous: null };

const initialState: ShopState = {
  products: { loading: false, error: null, data: emptyProducts },
  selectedProduct: { loading: false, error: null, data: null },
  categories: { loading: false, error: null, data: [] },
  banners: { loading: false, error: null, data: [] },
  compareList: [],
};

const shopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {
    clearSelectedProduct(state) {
      state.selectedProduct = { loading: false, error: null, data: null };
    },
    addToCompare(state, action) {
      if (state.compareList.length < 4 && !state.compareList.includes(action.payload)) {
        state.compareList.push(action.payload);
      }
    },
    removeFromCompare(state, action) {
      state.compareList = state.compareList.filter((id) => id !== action.payload);
    },
    clearCompare(state) {
      state.compareList = [];
    },
  },
  extraReducers: (builder) => {
    // Products
    builder.addCase(fetchShopProducts.pending, (s) => { s.products.loading = true; s.products.error = null; });
    builder.addCase(fetchShopProducts.fulfilled, (s, a) => { s.products.loading = false; s.products.data = a.payload; });
    builder.addCase(fetchShopProducts.rejected, (s, a) => { s.products.loading = false; s.products.error = a.payload as string; });

    // Single product
    builder.addCase(fetchShopProductById.pending, (s) => { s.selectedProduct.loading = true; s.selectedProduct.error = null; });
    builder.addCase(fetchShopProductById.fulfilled, (s, a) => { s.selectedProduct.loading = false; s.selectedProduct.data = a.payload; });
    builder.addCase(fetchShopProductById.rejected, (s, a) => { s.selectedProduct.loading = false; s.selectedProduct.error = a.payload as string; });

    // Categories
    builder.addCase(fetchShopCategories.pending, (s) => { s.categories.loading = true; s.categories.error = null; });
    builder.addCase(fetchShopCategories.fulfilled, (s, a) => { s.categories.loading = false; s.categories.data = a.payload; });
    builder.addCase(fetchShopCategories.rejected, (s, a) => { s.categories.loading = false; s.categories.error = a.payload as string; });

    // Banners
    builder.addCase(fetchActiveBanners.pending, (s) => { s.banners.loading = true; s.banners.error = null; });
    builder.addCase(fetchActiveBanners.fulfilled, (s, a) => { s.banners.loading = false; s.banners.data = a.payload; });
    builder.addCase(fetchActiveBanners.rejected, (s, a) => { s.banners.loading = false; s.banners.error = a.payload as string; });
  },
});

export const { clearSelectedProduct, addToCompare, removeFromCompare, clearCompare } = shopSlice.actions;
export default shopSlice.reducer;
