 import { createSlice } from '@reduxjs/toolkit';
 import { fetchBanners, createBanner, updateBanner, deleteBanner } from './banner.thunks';
 import type { Banner, OperationState } from '../types';
 
 interface BannerState {
   list: OperationState<Banner[]>;
   create: OperationState<Banner>;
   update: OperationState<Banner>;
   delete: OperationState<string>;
 }
 
 const initialState: BannerState = {
   list: { loading: false, error: null, data: [] },
   create: { loading: false, error: null },
   update: { loading: false, error: null },
   delete: { loading: false, error: null },
 };
 
 const bannerSlice = createSlice({
   name: 'banner',
   initialState,
   reducers: {},
   extraReducers: (builder) => {
     builder.addCase(fetchBanners.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchBanners.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchBanners.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(createBanner.pending, (state) => {
       state.create.loading = true;
       state.create.error = null;
     });
     builder.addCase(createBanner.fulfilled, (state, action) => {
       state.create.loading = false;
       state.list.data = [...(state.list.data || []), action.payload];
     });
     builder.addCase(createBanner.rejected, (state, action) => {
       state.create.loading = false;
       state.create.error = action.payload as string;
     });
 
     builder.addCase(updateBanner.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateBanner.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((b) =>
         b.bannerId === action.payload.bannerId ? action.payload : b
       );
     });
     builder.addCase(updateBanner.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
 
     builder.addCase(deleteBanner.pending, (state) => {
       state.delete.loading = true;
       state.delete.error = null;
     });
     builder.addCase(deleteBanner.fulfilled, (state, action) => {
       state.delete.loading = false;
       state.list.data = state.list.data?.filter((b) => b.bannerId !== action.payload);
     });
     builder.addCase(deleteBanner.rejected, (state, action) => {
       state.delete.loading = false;
       state.delete.error = action.payload as string;
     });
   },
 });
 
 export default bannerSlice.reducer;