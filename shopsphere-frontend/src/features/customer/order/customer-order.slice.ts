import { createSlice } from '@reduxjs/toolkit';
import type { Order, OperationState } from '@/features/admin/types';
import { fetchCustomerOrders, fetchCustomerOrderById, createOrder, updateOrder } from './customer-order.thunks';

interface CustomerOrderState {
  list: OperationState<Order[]>;
  selected: OperationState<Order | null>;
  create: OperationState;
}

const initialState: CustomerOrderState = {
  list: { loading: false, error: null, data: [] },
  selected: { loading: false, error: null, data: null },
  create: { loading: false, error: null },
};

const customerOrderSlice = createSlice({
  name: 'customerOrder',
  initialState,
  reducers: {
    clearSelectedOrder(state) {
      state.selected = { loading: false, error: null, data: null };
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchCustomerOrders.pending, (s) => { s.list.loading = true; s.list.error = null; });
    builder.addCase(fetchCustomerOrders.fulfilled, (s, a) => { s.list.loading = false; s.list.data = a.payload; });
    builder.addCase(fetchCustomerOrders.rejected, (s, a) => { s.list.loading = false; s.list.error = a.payload as string; });

    builder.addCase(fetchCustomerOrderById.pending, (s) => { s.selected.loading = true; s.selected.error = null; });
    builder.addCase(fetchCustomerOrderById.fulfilled, (s, a) => { s.selected.loading = false; s.selected.data = a.payload; });
    builder.addCase(fetchCustomerOrderById.rejected, (s, a) => { s.selected.loading = false; s.selected.error = a.payload as string; });

    builder.addCase(createOrder.pending, (s) => { s.create.loading = true; s.create.error = null; });
    builder.addCase(createOrder.fulfilled, (s, a) => { s.create.loading = false; s.list.data?.unshift(a.payload); });
    builder.addCase(createOrder.rejected, (s, a) => { s.create.loading = false; s.create.error = a.payload as string; });

    builder.addCase(updateOrder.fulfilled, (s, a) => {
      if (s.selected.data && s.selected.data.orderId === a.payload.orderId) {
        s.selected.data = a.payload;
      }
      const index = s.list.data?.findIndex(o => o.orderId === a.payload.orderId);
      if (index !== undefined && index !== -1 && s.list.data) {
        s.list.data[index] = a.payload;
      }
    });
  },
});

export const { clearSelectedOrder } = customerOrderSlice.actions;
export default customerOrderSlice.reducer;
