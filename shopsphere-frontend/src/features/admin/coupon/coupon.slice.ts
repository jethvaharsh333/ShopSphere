 import { createSlice } from '@reduxjs/toolkit';
 import { fetchCoupons, createCoupon, updateCoupon, deleteCoupon } from './coupon.thunks';
 import type { Coupon, OperationState } from '../types';
 
 interface CouponState {
   list: OperationState<Coupon[]>;
   create: OperationState<Coupon>;
   update: OperationState<Coupon>;
   delete: OperationState<string>;
 }
 
 const initialState: CouponState = {
   list: { loading: false, error: null, data: [] },
   create: { loading: false, error: null },
   update: { loading: false, error: null },
   delete: { loading: false, error: null },
 };
 
 const couponSlice = createSlice({
   name: 'coupon',
   initialState,
   reducers: {},
   extraReducers: (builder) => {
     builder.addCase(fetchCoupons.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchCoupons.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchCoupons.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(createCoupon.pending, (state) => {
       state.create.loading = true;
       state.create.error = null;
     });
     builder.addCase(createCoupon.fulfilled, (state, action) => {
       state.create.loading = false;
       state.list.data = [...(state.list.data || []), action.payload];
     });
     builder.addCase(createCoupon.rejected, (state, action) => {
       state.create.loading = false;
       state.create.error = action.payload as string;
     });
 
     builder.addCase(updateCoupon.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateCoupon.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((c) =>
         c.couponId === action.payload.couponId ? action.payload : c
       );
     });
     builder.addCase(updateCoupon.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
 
     builder.addCase(deleteCoupon.pending, (state) => {
       state.delete.loading = true;
       state.delete.error = null;
     });
     builder.addCase(deleteCoupon.fulfilled, (state, action) => {
       state.delete.loading = false;
       state.list.data = state.list.data?.filter((c) => c.couponId !== action.payload);
     });
     builder.addCase(deleteCoupon.rejected, (state, action) => {
       state.delete.loading = false;
       state.delete.error = action.payload as string;
     });
   },
 });
 
 export default couponSlice.reducer;