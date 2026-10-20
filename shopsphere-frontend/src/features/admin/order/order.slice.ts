 import { createSlice } from '@reduxjs/toolkit';
 import { fetchOrders, fetchOrderById, updateOrderStatus } from './order.thunks';
 import type { Order, OperationState } from '../types';
 
 interface OrderState {
   list: OperationState<Order[]>;
   selected: OperationState<Order | null>;
   update: OperationState<Order>;
 }
 
 const initialState: OrderState = {
   list: { loading: false, error: null, data: [] },
   selected: { loading: false, error: null, data: null },
   update: { loading: false, error: null },
 };
 
 const orderSlice = createSlice({
   name: 'order',
   initialState,
   reducers: {
     clearSelectedOrder(state) {
       state.selected = { loading: false, error: null, data: null };
     },
   },
   extraReducers: (builder) => {
     builder.addCase(fetchOrders.pending, (state) => {
       state.list.loading = true;
       state.list.error = null;
     });
     builder.addCase(fetchOrders.fulfilled, (state, action) => {
       state.list.loading = false;
       state.list.data = action.payload;
     });
     builder.addCase(fetchOrders.rejected, (state, action) => {
       state.list.loading = false;
       state.list.error = action.payload as string;
     });
 
     builder.addCase(fetchOrderById.pending, (state) => {
       state.selected.loading = true;
       state.selected.error = null;
     });
     builder.addCase(fetchOrderById.fulfilled, (state, action) => {
       state.selected.loading = false;
       state.selected.data = action.payload;
     });
     builder.addCase(fetchOrderById.rejected, (state, action) => {
       state.selected.loading = false;
       state.selected.error = action.payload as string;
     });
 
     builder.addCase(updateOrderStatus.pending, (state) => {
       state.update.loading = true;
       state.update.error = null;
     });
     builder.addCase(updateOrderStatus.fulfilled, (state, action) => {
       state.update.loading = false;
       state.list.data = state.list.data?.map((o) =>
         o.orderId === action.payload.orderId ? action.payload : o
       );
       if (state.selected.data?.orderId === action.payload.orderId) {
         state.selected.data = action.payload;
       }
     });
     builder.addCase(updateOrderStatus.rejected, (state, action) => {
       state.update.loading = false;
       state.update.error = action.payload as string;
     });
   },
 });
 
 export const { clearSelectedOrder } = orderSlice.actions;
 export default orderSlice.reducer;