 import { createSlice } from '@reduxjs/toolkit';
 import { fetchPayments, fetchPaymentById } from './payment.thunks';
 import type { Payment, OperationState } from '../types';
 
 interface PaymentState {
   list: OperationState<Payment[]>;
   selected: OperationState<Payment | null>;
 }
 
 const initialState: PaymentState = {
   list: { loading: false, error: null, data: [] },
   selected: { loading: false, error: null, data: null },
 };
 
 const paymentSlice = createSlice({
   name: 'payment',
   initialState,
   reducers: {
     clearSelectedPayment(state) {
       state.selected = { loading: false, error: null, data: null };
     },
   },
   extraReducers: (builder) => {
     builder.addCase(fetchPayments.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchPayments.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchPayments.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(fetchPaymentById.pending, (state) => {
       state.selected.loading = true;
       state.selected.error = null;
     });
     builder.addCase(fetchPaymentById.fulfilled, (state, action) => {
       state.selected.loading = false;
       state.selected.data = action.payload;
     });
     builder.addCase(fetchPaymentById.rejected, (state, action) => {
       state.selected.loading = false;
       state.selected.error = action.payload as string;
     });
   },
 });
 
 export const { clearSelectedPayment } = paymentSlice.actions;
 export default paymentSlice.reducer;