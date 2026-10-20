 import { createSlice } from '@reduxjs/toolkit';
 import { fetchCategories, createCategory, updateCategory, deleteCategory } from './category.thunks';
 import type { Category, OperationState } from '../types';
 
 interface CategoryState {
   list: OperationState<Category[]>;
   create: OperationState<Category>;
   update: OperationState<Category>;
   delete: OperationState<string>;
 }
 
 const initialState: CategoryState = {
   list: { loading: false, error: null, data: [] },
   create: { loading: false, error: null },
   update: { loading: false, error: null },
   delete: { loading: false, error: null },
 };
 
 const categorySlice = createSlice({
   name: 'category',
   initialState,
   reducers: {
     clearCategoryErrors(state) {
       state.list.error = null;
       state.create.error = null;
       state.update.error = null;
       state.delete.error = null;
     },
   },
   extraReducers: (builder) => {
     builder.addCase(fetchCategories.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchCategories.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchCategories.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(createCategory.pending, (state) => {
       state.create.loading = true;
       state.create.error = null;
     });
     builder.addCase(createCategory.fulfilled, (state, action) => {
       state.create.loading = false;
       state.list.data = [...(state.list.data || []), action.payload];
     });
     builder.addCase(createCategory.rejected, (state, action) => {
       state.create.loading = false;
       state.create.error = action.payload as string;
     });
 
     builder.addCase(updateCategory.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateCategory.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((c) =>
         c.categoryId === action.payload.categoryId ? action.payload : c
       );
     });
     builder.addCase(updateCategory.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
 
     builder.addCase(deleteCategory.pending, (state) => {
       state.delete.loading = true;
       state.delete.error = null;
     });
     builder.addCase(deleteCategory.fulfilled, (state, action) => {
       state.delete.loading = false;
       state.list.data = state.list.data?.filter((c) => c.categoryId !== action.payload);
     });
     builder.addCase(deleteCategory.rejected, (state, action) => {
       state.delete.loading = false;
       state.delete.error = action.payload as string;
     });
   },
 });
 
 export const { clearCategoryErrors } = categorySlice.actions;
 export default categorySlice.reducer;