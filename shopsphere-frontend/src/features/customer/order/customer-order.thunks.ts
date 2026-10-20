import { createAsyncThunk } from '@reduxjs/toolkit';
import { CreateOrderResponse, customerOrderApi } from './services/customer-order.api';
import type { Order } from '@/features/admin/types';

export const fetchCustomerOrders = createAsyncThunk<Order[], void>(
  'customerOrder/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await customerOrderApi.getMyOrders();
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch orders');
    }
  }
);

export const fetchCustomerOrderById = createAsyncThunk<Order, string>(
  'customerOrder/fetchById',
  async (orderId, { rejectWithValue }) => {
    try {
      return await customerOrderApi.getById(orderId);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch order');
    }
  }
);

export const createOrder = createAsyncThunk<CreateOrderResponse, Partial<Order>>(
  'customerOrder/create',
  async (order, { rejectWithValue }) => {
    try {
      return await customerOrderApi.create(order);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to create order');
    }
  }
);

export const updateOrder = createAsyncThunk<Order, { orderId: string; updates: Partial<Order> }>(
  'customerOrder/update',
  async ({ orderId, updates }, { rejectWithValue }) => {
    try {
      return await customerOrderApi.update(orderId, updates);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to update order');
    }
  }
);
