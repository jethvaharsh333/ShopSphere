import { createSlice } from "@reduxjs/toolkit";
import {
  fetchProducts,
  fetchProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkCreateProducts,
} from "./product.thunks";
import type { Product, OperationState } from "../types";

interface ProductState {
  list: OperationState<Product[]>;
  selected: OperationState<Product | null>;
  create: OperationState<Product>;
  update: OperationState<Product>;
  delete: OperationState<string>;
  bulkCreate: OperationState<Product[]>;
}

const initialState: ProductState = {
  list: { loading: false, error: null, data: [] },
  selected: { loading: false, error: null, data: null },
  create: { loading: false, error: null },
  update: { loading: false, error: null },
  delete: { loading: false, error: null },
  bulkCreate: { loading: false, error: null, data: [] },
};

const productSlice = createSlice({
  name: "product",
  initialState,
  reducers: {
    clearSelectedProduct(state) {
      state.selected = { loading: false, error: null, data: null };
    },
    clearProductErrors(state) {
      state.list.error = null;
      state.create.error = null;
      state.update.error = null;
      state.delete.error = null;
      state.bulkCreate.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch all
    builder.addCase(fetchProducts.pending, (state) => {
      state.list.loading = true;
      state.list.error = null;
    });
    builder.addCase(fetchProducts.fulfilled, (state, action) => {
      state.list.loading = false;
      state.list.data = action.payload;
    });
    builder.addCase(fetchProducts.rejected, (state, action) => {
      state.list.loading = false;
      state.list.error = action.payload as string;
    });

    // Fetch by ID
    builder.addCase(fetchProductById.pending, (state) => {
      state.selected.loading = true;
      state.selected.error = null;
    });
    builder.addCase(fetchProductById.fulfilled, (state, action) => {
      state.selected.loading = false;
      state.selected.data = action.payload;
    });
    builder.addCase(fetchProductById.rejected, (state, action) => {
      state.selected.loading = false;
      state.selected.error = action.payload as string;
    });

    // Create
    builder.addCase(createProduct.pending, (state) => {
      state.create.loading = true;
      state.create.error = null;
    });
    builder.addCase(createProduct.fulfilled, (state, action) => {
      state.create.loading = false;
      state.list.data = [...(state.list.data || []), action.payload];
    });
    builder.addCase(createProduct.rejected, (state, action) => {
      state.create.loading = false;
      state.create.error = action.payload as string;
    });

    // Update
    builder.addCase(updateProduct.pending, (state) => {
      state.update.loading = true;
      state.update.error = null;
    });
    builder.addCase(updateProduct.fulfilled, (state, action) => {
      state.update.loading = false;
      state.list.data = state.list.data?.map((p) =>
        p.productId === action.payload.productId ? action.payload : p,
      );
      if (state.selected.data?.productId === action.payload.productId) {
        state.selected.data = action.payload;
      }
    });
    builder.addCase(updateProduct.rejected, (state, action) => {
      state.update.loading = false;
      state.update.error = action.payload as string;
    });

    // Delete
    builder.addCase(deleteProduct.pending, (state) => {
      state.delete.loading = true;
      state.delete.error = null;
    });
    builder.addCase(deleteProduct.fulfilled, (state, action) => {
      state.delete.loading = false;
      state.list.data = state.list.data?.filter(
        (p) => p.productId !== action.payload,
      );
    });
    builder.addCase(deleteProduct.rejected, (state, action) => {
      state.delete.loading = false;
      state.delete.error = action.payload as string;
    });

    // Bulk create
    builder.addCase(bulkCreateProducts.pending, (state) => {
      state.bulkCreate.loading = true;
      state.bulkCreate.error = null;
    });
    builder.addCase(bulkCreateProducts.fulfilled, (state, action) => {
      state.bulkCreate.loading = false;
      state.bulkCreate.data = action.payload;
      state.list.data = [...(state.list.data || []), ...action.payload];
    });
    builder.addCase(bulkCreateProducts.rejected, (state, action) => {
      state.bulkCreate.loading = false;
      state.bulkCreate.error = action.payload as string;
    });
  },
});

export const { clearSelectedProduct, clearProductErrors } =
  productSlice.actions;
export default productSlice.reducer;
