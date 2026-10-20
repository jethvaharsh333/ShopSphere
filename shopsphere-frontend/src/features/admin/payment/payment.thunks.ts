 import { createAsyncThunk } from '@reduxjs/toolkit';
 import { paymentApi } from './services/payment.api';
 import type { Payment } from '../types';
 
 export const fetchPayments = createAsyncThunk<Payment[]>(
   'payment/fetchAll',
   async (_, { rejectWithValue }) => {
     try {
       return await paymentApi.getAll();
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch payments');
     }
   }
 );
 
 export const fetchPaymentById = createAsyncThunk<Payment, string>(
   'payment/fetchById',
   async (id, { rejectWithValue }) => {
     try {
       return await paymentApi.getById(id);
     } catch (error: any) {
       return rejectWithValue(error.message || 'Failed to fetch payment');
     }
   }
 );