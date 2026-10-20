 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { orderApi } from './services/order.api';
 import type { Order, OrderStatus } from '../types';
 
 export const fetchOrders = createAsyncThunk<Order[]>(
   'order/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await orderApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch orders');
     }
   }
 );
 
 export const fetchOrderById = createAsyncThunk<Order, string>(
   'order/fetchById',
   async (id, { rejectWithValue }) => {
     try {
       return await orderApi.getById(id);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch order');
     }
   }
 );
 
 export const updateOrderStatus = createAsyncThunk<Order, { id: string; status: OrderStatus }>(
   'order/updateStatus',
   async ({ id, status }, { rejectWithValue }) => {
     try {
       return await orderApi.updateStatus(id, status);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to update order status');
     }
   }
 );